import fs from 'node:fs';
const dir = process.env.DATA_DIR || './data', file = dir + '/db.json';
fs.mkdirSync(dir, { recursive: true });
export const db = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : { users: {}, sessions: {}, groups: {} };
export function save() {
  fs.writeFileSync(file + '.tmp', JSON.stringify(db));
  fs.renameSync(file + '.tmp', file);
}
