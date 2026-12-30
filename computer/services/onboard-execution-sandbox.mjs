import { getQuickJS } from 'quickjs-emscripten';
import { MemoryVFS, PaperRuntimeSandbox } from '../engines/unified-execution-spine/src/pure-synthia/integration/paper-runtime-sandbox.js';

// Keep the donor's VFS and execution-spine contract; no process, network,
// Docker, native module loader, or host-eval fallback is exposed to artifacts.
const MAX_BYTES = 512 * 1024;
const MAX_OUTPUT = 128 * 1024;
const MAX_FILES = 128;

// This function runs entirely in the isolated guest, never in the host.
function guest(input) {
  const norm = path => {
    const parts = [];
    for (const part of String(path || '/').split(String.fromCharCode(92)).join('/').split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') parts.pop(); else parts.push(part);
    }
    return '/' + parts.join('/');
  };
  const encode = value => {
    const result = [];
    for (const char of String(value ?? '')) {
      let c = char.codePointAt(0);
      if (c >= 0xd800 && c <= 0xdfff) c = 0xfffd;
      if (c < 128) result.push(c);
      else if (c < 2048) result.push(192 | c >> 6, 128 | c & 63);
      else if (c < 65536) result.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
      else result.push(240 | c >> 18, 128 | c >> 12 & 63, 128 | c >> 6 & 63, 128 | c & 63);
      if (result.length > input.maxBytes) throw new Error('VFS_LIMIT');
    }
    return Uint8Array.from(result);
  };
  const decode = value => {
    let out = '';
    for (let i = 0; i < value.length;) {
      const b = value[i++];
      const n = b < 128 ? 0 : b >= 194 && b <= 223 ? 1 : b >= 224 && b <= 239 ? 2 : b >= 240 && b <= 244 ? 3 : -1;
      if (n < 0) { out += '\ufffd'; continue; }
      let c = b & [127,31,15,7][n];
      let j = 0;
      while (j < n && i < value.length && (value[i] & 192) === 128 &&
        !(j === 0 && ((b === 224 && value[i] < 160) || (b === 237 && value[i] >= 160) || (b === 240 && value[i] < 144) || (b === 244 && value[i] >= 144)))) {
        c = (c << 6) | (value[i++] & 63); j++;
      }
      out += j === n ? String.fromCodePoint(c) : '\ufffd';
    }
    return out.charCodeAt(0) === 0xfeff ? out.slice(1) : out;
  };
  const files = new Map(input.files.map(file => [norm(file.path), Uint8Array.from(file.bytes)]));
  const vfs = {
    readBytes: p => files.has(norm(p)) ? new Uint8Array(files.get(norm(p))) : null,
    readText: p => files.has(norm(p)) ? decode(files.get(norm(p))) : null,
    exists: p => files.has(norm(p)),
    list: (p = '/') => [...files].filter(([key]) => key.startsWith(norm(p))).map(([path,b]) => ({path,size:b.length})),
    remove: p => files.delete(norm(p)),
    write: (p, value) => {
      const path = norm(p);
      if (path.length > 1024) throw new Error('VFS_PATH_LIMIT');
      const bytes = value instanceof Uint8Array ? new Uint8Array(value) : encode(value);
      let size = bytes.length;
      for (const [key,b] of files) if (key !== path) size += b.length;
      if (size > input.maxBytes || (!files.has(path) && files.size >= input.maxFiles)) throw new Error('VFS_LIMIT');
      files.set(path, bytes);
      return {path,size:bytes.length};
    }
  };
  const stdout = [];
  let outputSize = 0;
  const push = (...values) => {
    const line = values.map(v => typeof v === 'string' ? v : JSON.stringify(v)).join(' ');
    outputSize += line.length + 1;
    if (outputSize > input.maxOutput) throw new Error('OUTPUT_LIMIT');
    stdout.push(line);
  };
  const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
  let result = null;
  // Capture serialization primitives before running user code.
  const stringify = JSON.stringify;
  const fail = e => { result = stringify({ok:false,error:String(e?.message || e).slice(0,4096)}); };
  (async () => {
    const fn = new AsyncFunction('payload','vfs','console','context','"use strict";\n' + input.source);
    const returnValue = await fn(input.payload, vfs, {log:push,info:push,warn:push,error:push}, input.context);
    const output = stringify({ok:true, stdout, returnValue, files:[...files].map(([path,b])=>({path,bytes:Array.from(b)}))});
    if (output.length > input.maxBytes * 5 + input.maxOutput) throw new Error('RESULT_LIMIT');
    result = output;
  })().catch(fail);
  return () => result;
}

export class OnboardExecutionSandbox extends PaperRuntimeSandbox {
  constructor({ timeoutMs = 2000 } = {}) {
    super({allowHostFallback:false});
    this.timeoutMs = timeoutMs;
    this.queue = Promise.resolve();
  }
  initWorker() { return false; }
  available() { return true; }
  executeJavaScript(source, options = {}) {
    const next = this.queue.then(() => this.runGuest(source, options));
    this.queue = next.catch(() => {});
    return next;
  }
  async runGuest(source, {payload = {}, context = {}, files = []} = {}) {
    if (typeof source !== 'string' || source.length > 500000) throw new Error('SOURCE_LIMIT');
    const staged = new MemoryVFS();
    for (const file of this.vfs.snapshot()) staged.put(file.path, file.bytes);
    for (const file of files) staged.put(file.path, file.bytes ?? file.content ?? '');
    const snapshot = staged.snapshot();
    if (snapshot.length > MAX_FILES || snapshot.some(f => f.path.length > 1024) ||
        snapshot.reduce((n,f)=>n+f.bytes.length,0)>MAX_BYTES) throw new Error('VFS_LIMIT');
    const data = JSON.stringify({source,payload,context,files:snapshot.map(f=>({path:f.path,bytes:Array.from(f.bytes)})),
      maxBytes:MAX_BYTES,maxOutput:MAX_OUTPUT,maxFiles:MAX_FILES});
    if (data.length > MAX_BYTES * 5 + 1000000) throw new Error('INPUT_LIMIT');
    const q = await getQuickJS();
    const runtime = q.newRuntime();
    runtime.setMemoryLimit(48 * 1024 * 1024);
    runtime.setMaxStackSize(512 * 1024);
    const deadline = Date.now() + this.timeoutMs;
    runtime.setInterruptHandler(() => Date.now() >= deadline);
    const vm = runtime.newContext();
    let getter;
    function take(response) {
      if (!response.error) return response.value;
      try { throw new Error('ISOLATED_EXECUTION_FAILED: ' + JSON.stringify(vm.dump(response.error))); }
      finally { response.error.dispose(); }
    }
    try {
      getter = take(vm.evalCode('(' + guest.toString() + ')(' + data + ')','synthia-onboard.js'));
      for (;;) {
        if (Date.now() >= deadline) throw new Error('EXECUTION_TIMEOUT');
        const handle = take(vm.callFunction(getter,vm.undefined));
        let raw;
        try { raw = vm.dump(handle); } finally { handle.dispose(); }
        if (typeof raw === 'string') {
          if (raw.length > MAX_BYTES * 5 + MAX_OUTPUT) throw new Error('RESULT_LIMIT');
          const output = JSON.parse(raw);
          if (!output.ok) throw new Error('ISOLATED_EXECUTION_FAILED: ' + output.error);
          if (!Array.isArray(output.files) || output.files.length > MAX_FILES ||
              !Array.isArray(output.stdout) || output.stdout.some(s=>typeof s!=='string') ||
              output.stdout.reduce((n,s)=>n+s.length+1,0)>MAX_OUTPUT) throw new Error('RESULT_LIMIT');
          const next = new MemoryVFS();
          let size = 0;
          for (const file of output.files) {
            if (typeof file.path !== 'string' || file.path.length > 1024 || !Array.isArray(file.bytes) ||
                file.bytes.some(x=>!Number.isInteger(x)||x<0||x>255)) throw new Error('INVALID_VFS_RESULT');
            size += file.bytes.length;
            if (size > MAX_BYTES) throw new Error('VFS_LIMIT');
            next.put(file.path,Uint8Array.from(file.bytes));
          }
          this.vfs = next;
          return {ok:true,engine:'onboard-quickjs-execution-spine',stdout:output.stdout,returnValue:output.returnValue,
            isolation:'local-memory-limited-guest'};
        }
        const jobs = runtime.executePendingJobs(64);
        if (jobs.error) {
          try { throw new Error('ISOLATED_EXECUTION_FAILED: ' + JSON.stringify(jobs.context.dump(jobs.error))); }
          finally { jobs.error.dispose(); }
        }
        if (jobs.value === 0) throw new Error('ASYNC_RESULT_UNRESOLVED');
      }
    } finally { getter?.dispose(); vm.dispose(); runtime.dispose(); }
  }
  async executeWasm() { throw new Error('ISOLATED_WASM_UNAVAILABLE: Wasm artifacts are not required by the onboard chamber'); }
}
