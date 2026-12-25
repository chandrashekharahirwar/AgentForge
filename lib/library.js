import {DatabaseSync} from 'node:sqlite';
import {createHash, randomUUID} from 'node:crypto';
import {mkdtemp, readFile, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {get, put, BlobPreconditionFailedError} from '@vercel/blob';
import {portableGraph} from '../dist/builder.js';

export class CloudError extends Error {
  constructor(status,message){super(message);this.status=status}
}
export const reject=(status,message)=>{throw new CloudError(status,message)};
const conflict=()=>reject(409,'The cloud copy changed. Reopen Cloud to get the latest version, or save a new copy.');
const limit=()=>reject(413,'Cloud limit reached. Use at most 30 workflows, 96 KB each and 1 MB total.');
export const identity=(method,id)=>createHash('sha256').update(method+'\0'+id).digest('hex');

export const storage={
  async read(path){
    const result=await get(path,{access:'private',useCache:false});
    if(!result)return null;
    if(result.statusCode!==200||!result.blob.etag||result.blob.size>3*1024*1024)throw Error('Invalid account file');
    return {bytes:new Uint8Array(await new Response(result.stream).arrayBuffer()),tag:result.blob.etag};
  },
  async write(path,bytes,tag){
    try{
      await put(path,bytes,{access:'private',addRandomSuffix:false,contentType:'application/vnd.sqlite3',
        ...(tag?{allowOverwrite:true,ifMatch:tag}:{allowOverwrite:false})});
    }catch(error){
      if(error instanceof BlobPreconditionFailedError||/already exists/i.test(error.message))conflict();
      throw error;
    }
  }
};

// One small, private SQLite database per identity. Only the verified session chooses the path.
// Each invocation gets its own directory. A stale writer cannot replace a newer snapshot.
export async function withAccount(store,owner,mode,run){
  if(!/^[a-f0-9]{64}$/.test(owner))reject(401,'Sign in again.');
  const path='accounts/v1/'+owner+'.sqlite';
  const snapshot=await store.read(path);
  if(!snapshot&&!['register','oauth'].includes(mode))reject(401,'Sign in again.');
  if(snapshot&&mode==='register')reject(409,'This passkey already exists. Sign in instead.');
  const root=await mkdtemp(join(tmpdir(),'af-'));
  const file=join(root,'account.sqlite');
  try{
    if(snapshot)await writeFile(file,snapshot.bytes,{mode:0o600});
    const db=new DatabaseSync(file);
    let result;
    try{
      db.exec('PRAGMA trusted_schema=OFF; PRAGMA secure_delete=ON;');
      if(!snapshot)db.exec(`
        CREATE TABLE account(id INTEGER PRIMARY KEY CHECK(id=1), passkey TEXT, used TEXT NOT NULL DEFAULT '[]');
        INSERT INTO account(id) VALUES(1);
        CREATE TABLE workflows(id TEXT PRIMARY KEY, version INTEGER NOT NULL, saved INTEGER NOT NULL, data TEXT NOT NULL);
      `);
      result=await run(db);
    }finally{db.close()}
    if(!snapshot||mode==='write')await store.write(path,await readFile(file),snapshot?.tag);
    return result;
  }finally{await rm(root,{recursive:true,force:true})}
}

function normalize(graph){
  let clean;
  try{clean=portableGraph(graph,{includeInput:true,share:true})}
  catch{reject(400,'Check the workflow for invalid nodes or credentials. Remove secrets before saving.')}
  const data=JSON.stringify(clean);
  if(Buffer.byteLength(data)>96*1024)limit();
  return data;
}
export function workflows(db,request){
  const {op,id,version}=request;
  if(op==='list')return {items:db.prepare(`SELECT id,version,saved,json_extract(data,'$.name') AS name,
    json_array_length(data,'$.nodes') AS nodes FROM workflows ORDER BY saved DESC,id`).all()};
  if(op==='create'){
    const key=randomUUID(),data=normalize(request.graph);
    if(db.prepare('SELECT count(*) AS n FROM workflows').get().n>=30)limit();
    db.prepare('INSERT INTO workflows VALUES (?,1,?,?)').run(key,Date.now(),data);
    checkSize(db);
    return {id:key,version:1};
  }
  if(typeof id!=='string'||id.length!==36)reject(400,'Invalid cloud ID.');
  const item=db.prepare('SELECT * FROM workflows WHERE id=?').get(id);
  if(!item)reject(404,'Cloud copy not found. Refresh your library.');
  if(op==='open')return {id,version:item.version,graph:JSON.parse(item.data)};
  if(version!==item.version)conflict();
  if(op==='remove'){
    db.prepare('DELETE FROM workflows WHERE id=?').run(id);
    db.exec('VACUUM');
    return {removed:true};
  }
  if(op!=='update')reject(400,'Unknown cloud operation.');
  db.prepare('UPDATE workflows SET version=version+1, saved=?, data=? WHERE id=?').run(Date.now(),normalize(request.graph),id);
  checkSize(db);
  return {id,version:version+1};
}
function checkSize(db){
  if(db.prepare('SELECT sum(length(CAST(data AS BLOB))) AS bytes FROM workflows').get().bytes>1024*1024)limit();
}
