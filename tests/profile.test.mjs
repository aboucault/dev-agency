import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateProfile, resolveProfileAsset } from '../server/profile.mjs';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { specialistName } from '../server/team.mjs';

test('validates a profile with named agents and asset overrides', () => {
  const p = validateProfile({agencyName:'Jojo', bossName:'Hubert', team:[{key:'devon',name:'Devon'}], assets:['boss.png']});
  assert.equal(p.agencyName, 'Jojo'); assert.equal(p.team[0].name, 'Devon');
  assert.equal(specialistName('devon_work', p.team), 'Devon');
});
test('rejects invalid profile paths and traversal', () => {
  assert.throws(() => validateProfile({assets:['../secret.png']}));
  assert.equal(resolveProfileAsset('/home/me/agency', ['boss.png'], '../boss.png'), null);
  assert.equal(resolveProfileAsset('/home/me/agency', ['boss.png'], 'other.png'), null);
  const dir = mkdtempSync(path.join(tmpdir(), 'agency-profile-'));
  try { mkdirSync(path.join(dir,'assets')); writeFileSync(path.join(dir,'assets/boss.png'),'x');
    assert.equal(resolveProfileAsset(dir, ['boss.png'], 'boss.png'), realpathSync(path.join(dir,'assets/boss.png')));
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
