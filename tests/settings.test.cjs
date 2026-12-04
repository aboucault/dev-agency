const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const src = readFileSync('public/js/preferences.js', 'utf8');
const run = values => {
  const storage = { getItem:k => values[k] ?? null, setItem:(k,v) => { values[k] = v; } };
  const scope = {localStorage:storage}; vm.createContext(scope);
  vm.runInContext(src + '\nthis.Prefs = OfficePreferences;', scope);
  return scope.Prefs;
};
test('office is the default and invalid saved themes are ignored', () => {
  assert.equal(run({}).load().theme, 'office');
  assert.equal(run({'jojo-theme':'unknown'}).load().theme, 'office');
});
test('theme and each pet choice survive reload', () => {
  const values = {}, prefs = run(values);
  prefs.save({theme:'poolrooms', brioche:true, pria:false});
  const loaded = run(values).load();
  assert.equal(loaded.theme, 'poolrooms'); assert.equal(loaded.brioche, true); assert.equal(loaded.pria, false);
});
test('agency name persists and defaults when empty', () => {
  const values = {}, prefs = run(values);
  assert.equal(prefs.load().agencyName, 'Agence Jojo 117');
  prefs.save({theme:'office', brioche:false, pria:false, agencyName:'My agency'});
  assert.equal(run(values).load().agencyName, 'My agency');
  prefs.save({theme:'office', brioche:false, pria:false, agencyName:'  '});
  assert.equal(run(values).load().agencyName, 'Agence Jojo 117');
});
