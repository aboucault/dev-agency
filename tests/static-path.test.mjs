import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolvePublicFile} from '../server/static-path.mjs';
const root='/tmp/project/public';
test('static paths remain confined to the public directory',()=>{
  assert.equal(resolvePublicFile(root,'/js/main.js'),'/tmp/project/public/js/main.js');
  assert.equal(resolvePublicFile(root,'/'),'/tmp/project/public/index.html');
  assert.equal(resolvePublicFile(root,'/%2e%2e%2fpublic-secrets%2fcredentials'),null);
  assert.equal(resolvePublicFile(root,'/%2e%2e%2fserver%2fserver.mjs'),null);
  assert.equal(resolvePublicFile(root,'/%'),null);
});
