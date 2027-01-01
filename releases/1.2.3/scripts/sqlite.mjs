import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
export function database(){
 const sql=new DatabaseSync(':memory:');
 for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+f,'utf8'));
 return {prepare(query){return {bind(...values){return {
  async first(){return sql.prepare(query).get(...values)},
  async all(){return {results:sql.prepare(query).all(...values)}},
  execute(){return {results:sql.prepare(query).all(...values)}}
 }}}},async batch(stmts){
   sql.exec('BEGIN');try{const results=stmts.map(stmt=>stmt.execute());sql.exec('COMMIT');return results}
   catch(e){sql.exec('ROLLBACK');throw e}
 }};
}
