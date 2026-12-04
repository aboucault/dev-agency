const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
test('French words remain intact when text wraps', () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync('public/js/bubbles.js', 'utf8') + '\nthis.wrap = wrapText;', context);
  const ctx = { measureText: text => ({ width: [...text].length }) };
  assert.deepEqual(Array.from(context.wrap(ctx, 'pour vérification', 13)), ['pour', 'vérification']);
});
test('a long first word wraps without exceeding the bubble width', () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync('public/js/bubbles.js', 'utf8') + '\nthis.wrap = wrapText;', context);
  const ctx = { measureText: text => ({ width: [...text].length }) };
  const lines = Array.from(context.wrap(ctx, 'anticonstitutionnellement ensuite', 8));
  assert(lines.every(line => line.length <= 8));
  assert.equal(lines.join('').replace(/\s/g, ''), 'anticonstitutionnellementensuite');
});
test('portrait bubbles remain below Hubert while preserving normal placement elsewhere', () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync('public/js/bubbles.js', 'utf8') + '\nthis.top = bubbleTop;', context);
  assert.equal(context.top(400, 114, 280), 280);
  assert.equal(context.top(700, 114, 280), 470);
  assert.equal(context.top(400, 114), 170);
});
