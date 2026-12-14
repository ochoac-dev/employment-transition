export class Conflict extends Error {}
export class Store {
  constructor(db) { this.db=db; }
  async read(key, fallback) {
    const row=await this.db.prepare('SELECT body, revision, updated_at FROM documents WHERE key = ?').bind(key).first();
    return row ? {data:JSON.parse(row.body),revision:row.revision,updatedAt:row.updated_at} : {data:structuredClone(fallback),revision:0,updatedAt:null};
  }
  async write(key,data,expectedRevision,guard=null) {
    if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0) throw new Error('Read the latest revision before writing.');
    const updatedAt=new Date().toISOString();
    const body=JSON.stringify(data);
    if(body.length>1000000) throw new Error('Workspace document exceeds the 1 MB limit.');
    const guardSQL=guard?' AND COALESCE((SELECT revision FROM documents WHERE key=?),0)=?':'';
    const guardArgs=guard?[guard.key,guard.revision]:[];
    const result=expectedRevision===0
      ? await this.db.prepare('INSERT INTO documents (key,body,revision,updated_at) SELECT ?,?,1,? WHERE 1=1'+guardSQL+' ON CONFLICT(key) DO NOTHING').bind(key,body,updatedAt,...guardArgs).run()
      : await this.db.prepare('UPDATE documents SET body=?, revision=revision+1, updated_at=? WHERE key=? AND revision=?'+guardSQL).bind(body,updatedAt,key,expectedRevision,...guardArgs).run();
    if(result.meta.changes!==1) throw new Conflict('The workspace changed. Read the latest version and reapply your intended edit.');
    return {data,revision:expectedRevision+1,updatedAt};
  }
}
