import {mkdirSync, readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const stateDir = fileURLToPath(new URL('../../last-perspective-private/',import.meta.url));
const require = createRequire(import.meta.url);
export function providerKey(name,env=process.env) {
  if (name!=='COVERR_API_KEY') throw new Error('Unknown credential');
  if (env[name]?.trim()) return env[name].trim();
  if (env!==process.env) return undefined;
  try { return readFileSync(join(stateDir,name),'utf8').trim() || undefined; }
  catch(e) { if(e.code!=='ENOENT') throw e; }
}

// All local REST and remote MCP requests reserve from the same rolling window,
// including protocol setup and failed requests. Other apps using the key have
// independent traffic, so an upstream 429 also suspends requests locally.
export function coverrQuota(key,{dir=stateDir,now=Date.now(),retryAfterMs}={}) {
  mkdirSync(dir,{recursive:true,mode:0o700});
  const {DatabaseSync}=require('node:sqlite');
  const db=new DatabaseSync(join(dir,'coverr-quota.sqlite'));
  const account=createHash('sha256').update(key).digest('hex');
  try {
    db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS requests(account TEXT, time INTEGER); CREATE TABLE IF NOT EXISTS pauses(account TEXT PRIMARY KEY, until INTEGER); BEGIN IMMEDIATE');
    db.prepare('DELETE FROM requests WHERE time<=?').run(now-3600000);
    db.prepare('DELETE FROM pauses WHERE until<=?').run(now);
    if(retryAfterMs!==undefined) {
      db.prepare('INSERT INTO pauses VALUES(?,?) ON CONFLICT(account) DO UPDATE SET until=MAX(until,excluded.until)').run(account,now+Math.max(1000,retryAfterMs));
    } else {
      const count=db.prepare('SELECT count(*) AS n FROM requests WHERE account=?').get(account).n;
      if(count>=50 || db.prepare('SELECT until FROM pauses WHERE account=?').get(account)) throw new Error('Coverr: cota temporária atingida (50 requisições por hora).');
      db.prepare('INSERT INTO requests VALUES(?,?)').run(account,now);
    }
    db.exec('COMMIT');
  } finally {db.close();}
}
