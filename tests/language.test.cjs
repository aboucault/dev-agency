const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const source = readFileSync('public/js/language.js', 'utf8');
function load(saved, language) {
  const storage = { value: saved, getItem() { return this.value; }, setItem(k, v) { this.value = v; } };
  const scope = {localStorage: storage, navigator: {language}};
  vm.createContext(scope); vm.runInContext(source + '\nthis.lang = OfficeLanguage;', scope);
  return {lang: scope.lang, storage};
}
test('detects supported browser languages and falls back to English', () => {
  assert.equal(load(null, 'fr-CA').lang.current, 'fr');
  assert.equal(load(null, 'de-DE').lang.current, 'en');
  assert.equal(load(null, 'en-GB').lang.current, 'en');
});
test('saved choice takes precedence after reload', () => {
  const {lang, storage} = load(null, 'fr-FR'); lang.set('en');
  assert.equal(storage.value, 'en'); assert.equal(load(storage.value, 'fr-FR').lang.current, 'en');
  assert.equal(lang.t('offline'), 'Disconnected');
});
test('ignores invalid saved choice', () => assert.equal(load('xx', 'fr-FR').lang.current, 'fr'));
