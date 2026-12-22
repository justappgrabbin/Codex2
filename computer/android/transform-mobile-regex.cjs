// Android Node Mobile v18 has no Unicode property-escape support.
// Transform actual regex-literal AST nodes in packaged copies only. The parser
// and regex transformer are already pinned by shell/kimi-linux/package-lock.json.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { parse } = require('../shell/kimi-linux/node_modules/@babel/parser');
const rewritePattern = require('../shell/kimi-linux/node_modules/regexpu-core');
const propertySyntax = /\\[pP]\{/;
function hasPropertyEscape(pattern) {
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] !== '\\') continue;
    const next = pattern[++i];
    if ((next === 'p' || next === 'P') && pattern[i + 1] === '{') return true;
  }
  return false;
}

function transform(text, path = '<source>') {
  if (!propertySyntax.test(text)) return text;
  const options = { sourceType: 'unambiguous', allowReturnOutsideFunction: true,
    allowAwaitOutsideFunction: true, plugins: ['jsx'], sourceFilename: path };
  const ast = parse(text, options);
  const stack = [ast.program];
  const edits = [];
  while (stack.length) {
    const node = stack.pop();
    if (!node || typeof node !== 'object') continue;
    if (node.type === 'RegExpLiteral' && hasPropertyEscape(node.pattern)
        && /[uv]/.test(node.flags)) {
      const sets = node.flags.includes('v');
      const flags = sets ? node.flags.replace('v', 'u') : node.flags;
      const rewritten = rewritePattern(node.pattern, node.flags, {
        unicodePropertyEscapes: 'transform',
        ...(sets ? { unicodeSetsFlag: 'transform' } : {})
      });
      if (hasPropertyEscape(rewritten)) {
        throw new Error(path + ': Unicode property escape remains after transformation');
      }
      // .source ensures embedded slash/newline escaping is valid in a literal.
      const literal = '/' + new RegExp(rewritten, flags).source + '/' + flags;
      edits.push({ start: node.start, end: node.end, literal });
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) stack.push(...value);
      else if (value && typeof value === 'object') stack.push(value);
    }
  }
  if (!edits.length) return text;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    text = text.slice(0, edit.start) + edit.literal + text.slice(edit.end);
  }
  parse(text, options);
  return text;
}

function selfTest() {
  // Comment and string must remain unchanged; positive/negative property
  // matching and delimiters remain equivalent in real host regex evaluation.
  const input = String.raw`// /\p{L}/u must not be changed
const untouched = "\\p{L}";
module.exports = [/[\p{L}\p{N}_]+/gu, /\P{L}+/gu, /[\p{L}/]+/gu, /plain/u, untouched];`;
  const output = transform(input, 'fixture.cjs');
  assert.notEqual(output, input);
  assert.ok(output.includes('// /\\p{L}/u must not be changed'));
  assert.ok(output.includes('const untouched = "\\\\p{L}";'));
  assert.equal(transform(output, 'fixture.cjs'), output);
  function evaluate(source) {
    const module = { exports: [] };
    // Controlled static fixture only, never repository or input source.
    new Function('module', source)(module);
    return module.exports;
  }
  const original = evaluate(input), adapted = evaluate(output);
  for (const sample of ['Café_１２٣ 東京 /a', '𐐀😀—', 'hello 123', 'Ω', 'العربية']) {
    for (let i=0; i<4; i++) assert.deepEqual(sample.match(adapted[i]), sample.match(original[i]));
  }
  assert.equal(adapted[4], original[4]);
  process.stderr.write('PASS mobile regex AST transform, idempotence, multilingual parity and untouched comments/strings\n');
}

if (require.main === module) {
  selfTest();
  const paths = JSON.parse(fs.readFileSync(0, 'utf8'));
  if (!Array.isArray(paths)) throw new TypeError('Expected JavaScript path array');
  const changed = Object.create(null);
  for (const path of paths) {
    const input = fs.readFileSync(path, 'utf8');
    const output = transform(input, path);
    if (output !== input) changed[path] = output;
  }
  process.stdout.write(JSON.stringify(changed));
}
module.exports = { transform, selfTest };
