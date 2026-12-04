import path from 'node:path';
import fs from 'node:fs';
const defaults = {agencyName:'Agence Jojo 117',bossName:'Hubert',team:[{key:'devon',name:'Devon'},{key:'ursula',name:'Ursula'},{key:'karen',name:'Karen'},{key:'gregoire',name:'Grégoire'}],assets:[]};
export function validateProfile(data = {}) {
  const result = {...defaults, ...data};
  if (typeof result.agencyName !== 'string' || typeof result.bossName !== 'string' || !result.agencyName.trim() || !result.bossName.trim()) throw new Error('Invalid agency or boss name');
  if (!Array.isArray(result.team) || result.team.length > 4 || result.team.some(x => !x || typeof x.key !== 'string' || !/^[a-z0-9-]+$/.test(x.key) || typeof x.name !== 'string' || !x.name.trim())) throw new Error('Invalid team');
  if (new Set(result.team.map(x=>x.key)).size !== result.team.length) throw new Error('Duplicate team key');
  if (!Array.isArray(result.assets) || result.assets.some(x => typeof x !== 'string' || !/^[A-Za-z0-9_-]+\.(png|jpg|svg)$/.test(x))) throw new Error('Invalid asset filename');
  return {agencyName:result.agencyName,bossName:result.bossName,team:result.team,assets:result.assets};
}
export function loadProfile(dir) {
  return validateProfile(dir ? JSON.parse(fs.readFileSync(path.join(dir,'profile.json'),'utf8')) : {});
}
export function resolveProfileAsset(dir, assets, name) {
  if (!dir || !assets.includes(name) || !/^[A-Za-z0-9_-]+\.(png|jpg|svg)$/.test(name)) return null;
  let root, file; try { root = fs.realpathSync(path.join(dir,'assets')); file = fs.realpathSync(path.join(root,name)); } catch { return null; }
  return path.dirname(file) === root ? file : null;
}
