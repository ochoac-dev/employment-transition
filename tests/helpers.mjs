import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function database(path=':memory:') {
  const sql=new DatabaseSync(path);
  sql.exec(readFileSync(new URL('../drizzle/0000_documents.sql',import.meta.url),'utf8').replace('CREATE TABLE documents','CREATE TABLE IF NOT EXISTS documents'));
  return {prepare(query){const statement=sql.prepare(query);let args=[];const wrapper={bind(...values){args=values;return wrapper;},async first(){return statement.get(...args)??null;},async run(){return {meta:{changes:statement.run(...args).changes}};}};return wrapper;},close(){sql.close();}};
}
