import test from 'node:test';
import assert from 'node:assert/strict';
import { OnboardExecutionSandbox } from '../services/onboard-execution-sandbox.mjs';
import { SynthiaSystem } from '../engines/unified-execution-spine/src/synthia-system.mjs';

test('local isolated guest supports async, copied VFS, UTF-8 and committed outputs', async () => {
  const s = new OnboardExecutionSandbox();
  const result = await s.executeJavaScript('const data = vfs.readBytes("input"); data[0]=0; console.log(vfs.readText("input")); vfs.write("output", "π𐐀"); return await Promise.resolve(payload.x*2);',
    {payload:{x:21},files:[{path:'/input',content:'hello'}]});
  assert.deepEqual(result.stdout,['hello']);
  assert.equal(result.returnValue,42);
  assert.equal(s.vfs.text('/output'),'π𐐀');
  assert.equal(s.vfs.text('/input'),'hello');
  assert.equal((await s.executeJavaScript('console.log(vfs.readText("output"),vfs.readText("missing"));')).stdout[0],'π𐐀 null');
  await assert.rejects(s.executeJavaScript('vfs.write("output","bad"); throw Error("rollback");'),/rollback/);
  assert.equal(s.vfs.text('/output'),'π𐐀');
  await s.executeJavaScript('vfs.remove("output");');
  assert.equal(s.vfs.has('/output'),false);
});

test('guest cannot import host modules, access host globals, or run unbounded', async () => {
  const s = new OnboardExecutionSandbox({timeoutMs:300});
  assert.deepEqual((await s.executeJavaScript('console.log(typeof process,typeof require,typeof fetch,typeof WebAssembly)')).stdout,['undefined undefined undefined undefined']);
  await assert.rejects(s.executeJavaScript('await import("node:fs")'),/could not load module|ISOLATED_EXECUTION_FAILED/);
  await assert.rejects(s.executeJavaScript('while(true){}'),/TIMEOUT|interrupt/i);
  await assert.rejects(s.executeJavaScript('await new Promise(()=>{});'),/ASYNC_RESULT_UNRESOLVED/);
  assert.deepEqual((await s.executeJavaScript('console.log(42)')).stdout,['42']);
  await assert.rejects(s.executeWasm(new Uint8Array()),/ISOLATED_WASM_UNAVAILABLE/);
});

test('unchanged original pipeline executes JavaScript, synthesizes Python and handles data without Docker', async () => {
  const system = new SynthiaSystem();
  system.execution.sandbox = new OnboardExecutionSandbox();
  const fixtures = [
    {name:'test.js',type:'javascript',content:'console.log(6*7)',expected:'42'},
    {name:'test.py',type:'python',content:'print(6 * 7)',expected:'42'},
    {name:'test.json',type:'json',content:'{"answer":42}'}
  ];
  for (const {expected,...artifact} of fixtures) {
    const r = await system.executeArtifact(artifact);
    assert.equal(r.ok,true);
    assert.equal(r.pipeline.stages.length,11);
    assert.ok(r.pipeline.stages.every(stage=>stage.ok));
    assert.ok(r.canonicalAddress);
    if (expected) {
      assert.equal(r.result.engine,'onboard-quickjs-execution-spine');
      assert.deepEqual(r.result.stdout,[expected]);
    } else assert.deepEqual(r.result.returnValue,{answer:42});
  }
  const unsupported = await system.executeArtifact({name:'test.rb',type:'ruby',content:'puts 42'});
  assert.equal(unsupported.ok,false);
});

test('size frontier is explicit: resolver counts complete stream, but graph retains 4096 states',()=>{
  const system=new SynthiaSystem();
  const d=system.addressResolver.descend({bytes:new Uint8Array(600000)});
  assert.equal(d.byteLength,600000);
  assert.equal(d.sixBitStateCount,800000);
  assert.equal(d.sixBitStates.length,4096);
});
