import path from 'node:path';

// A path prefix alone also matches sibling directories such as public-secrets.
export function resolvePublicFile(root, pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return null; }
  if (decoded.includes('\0')) return null;
  if (decoded === '/') decoded = '/index.html';
  const file = path.resolve(root, '.' + decoded);
  const relative = path.relative(root, file);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) return null;
  return file;
}
