import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../dist/server/index.js';
// SQLite adapter models the D1 prepare/bind/run and atomic batch contract.
function database(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync('drizzle/0000_hydra.sql','utf8'));
 const db={prepare(query){return {bind(...args){return {exec(){const stmt=sql.prepare(query);if(/^SELECT/i.test(query))return {results:stmt.all(...args)};return stmt.run(...args)},async run(){return this.exec()}}}}},async batch(stmts){sql.exec('BEGIN');try{const r=stmts.map(s=>s.exec());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}};
 return db;
}
const origin='https://hydrashop.test';
async function call(db,path,owner,body,otherOrigin=origin){
 const headers={};if(owner)headers['oai-authenticated-user-id']=owner;
 if(body!==undefined){headers.Origin=otherOrigin;headers['Content-Type']='application/json'}
 const response=await worker.fetch(new Request(origin+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)}),{DB:db});
 return {status:response.status,data:await response.json()};
}
test('API rejects anonymous database access and cross-origin writes',async()=>{const db=database();assert.equal((await call(db,'/api/state')).status,401);assert.equal((await call(db,'/api/reset','a',{},'https://other.test')).status,403)});
test('order persists and stock is deducted with server-calculated total',async()=>{const db=database();const start=await call(db,'/api/state','a');const r=await call(db,'/api/order','a',{cart:{mug:2},total:1});assert.equal(r.status,201);assert.equal(r.data.placed.total,3600);const after=await call(db,'/api/state','a');assert.equal(after.data.orders.length,1);assert.equal(after.data.products[0].stock,start.data.products[0].stock-2)});
test('overselling rolls back orders, line items and previous stock changes',async()=>{const db=database();await call(db,'/api/stock','a',{id:'tote',quantity:1});const r=await call(db,'/api/order','a',{cart:{mug:2,tote:3}});assert.equal(r.status,409);const state=await call(db,'/api/state','a');assert.equal(state.data.products[0].stock,12);assert.equal(state.data.products[1].stock,1);assert.equal(state.data.orders.length,0)});
test('accounts have separate inventory and order histories; reset is scoped',async()=>{const db=database();await call(db,'/api/order','a',{cart:{mug:1}});await call(db,'/api/order','b',{cart:{mug:2}});await call(db,'/api/reset','a',{});const a=await call(db,'/api/state','a'),b=await call(db,'/api/state','b');assert.equal(a.data.orders.length,0);assert.equal(a.data.products[0].stock,12);assert.equal(b.data.orders.length,1);assert.equal(b.data.products[0].stock,10)});
test('invalid quantities and unknown products rejected',async()=>{const db=database();assert.equal((await call(db,'/api/order','a',{cart:{mug:-1}})).status,400);assert.equal((await call(db,'/api/stock','a',{id:'bad',quantity:1})).status,400)});
test('compiled worker serves page and image bytes',async()=>{const db=database();const page=await worker.fetch(new Request(origin),{DB:db});assert.match(await page.text(),/HydraShop/);const img=await worker.fetch(new Request(origin+'/products.webp'),{DB:db});assert.equal(img.headers.get('content-type'),'image/webp');assert.ok((await img.arrayBuffer()).byteLength>1000)});
