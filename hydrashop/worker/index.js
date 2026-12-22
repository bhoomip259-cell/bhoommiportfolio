import {initialProducts,total} from './store.mjs';
import {assets} from './assets.mjs';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function initialize(db,owner){
 await db.batch(initialProducts.map(p=>db.prepare('INSERT OR IGNORE INTO inventory(owner,product_id,quantity) VALUES(?,?,?)').bind(owner,p.id,p.stock)));
}
async function getState(db,owner){
 const [stock,orders,items]=await db.batch([
 db.prepare('SELECT product_id,quantity FROM inventory WHERE owner=?').bind(owner),
 db.prepare('SELECT id,date,total FROM orders WHERE owner=? ORDER BY date DESC').bind(owner),
 db.prepare('SELECT i.order_id,i.product_id AS id,i.name,i.quantity,i.price FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.owner=?').bind(owner)]);
 const quantities=Object.fromEntries(stock.results.map(p=>[p.product_id,p.quantity]));
 return {products:initialProducts.map(p=>({...p,stock:quantities[p.id]??0})),orders:orders.results.map(o=>({...o,items:items.results.filter(i=>i.order_id===o.id).map(({order_id,...i})=>i)}))};
}
export async function api(request,db,owner){
 if(!owner)return json({error:'Sign in to access your private demo.'},401);
 const url=new URL(request.url),path=url.pathname;
 if(request.method!=='GET' && request.headers.get('Origin')!==url.origin)return json({error:'Invalid origin.'},403);
 if(!db)return json({error:'Database unavailable.'},503);
 try {
 await initialize(db,owner);
 if(path==='/api/state'&&request.method==='GET')return json(await getState(db,owner));
 if(request.method!=='POST')return json({error:'Not found.'},404);
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Expected JSON.'},415);
 let body;try{body=await request.json()}catch{return json({error:'Invalid JSON.'},400)}
 if(!body||typeof body!=='object')return json({error:'Invalid request.'},400);
 if(path==='/api/stock'){
 const {id,quantity}=body;if(!initialProducts.some(p=>p.id===id)||!Number.isInteger(quantity)||quantity<0||quantity>9999)return json({error:'Invalid product or quantity.'},400);
 await db.prepare('UPDATE inventory SET quantity=? WHERE owner=? AND product_id=?').bind(quantity,owner,id).run();
 }else if(path==='/api/order'){
 const cart=body.cart;if(!cart||typeof cart!=='object'||Array.isArray(cart)||!Object.keys(cart).length||Object.keys(cart).length>initialProducts.length)return json({error:'Invalid or empty bag.'},400);
 const selections=Object.entries(cart).map(([id,q])=>({product:initialProducts.find(p=>p.id===id),q}));
 if(selections.some(({product,q})=>!product||!Number.isInteger(q)||q<1||q>9999))return json({error:'Invalid cart quantity.'},400);
 const id='HYD-'+crypto.randomUUID().slice(0,12).toUpperCase(),date=new Date().toISOString(),amount=total(cart,initialProducts);
 // The CHECK constraint rejects negative stock; D1 batch rolls back all statements on failure.
 const statements=[db.prepare('INSERT INTO orders(id,owner,date,total) VALUES(?,?,?,?)').bind(id,owner,date,amount)];
 for(const {product:p,q} of selections){
 statements.push(db.prepare('UPDATE inventory SET quantity=quantity-? WHERE owner=? AND product_id=?').bind(q,owner,p.id));
 statements.push(db.prepare('INSERT INTO order_items(order_id,product_id,name,quantity,price) VALUES(?,?,?,?,?)').bind(id,p.id,p.name,q,p.price));
 }
 try{await db.batch(statements)}catch(e){if(String(e).includes('CHECK constraint failed'))return json({error:'Stock has changed. Please review your bag.'},409);throw e}
 return json({...await getState(db,owner),placed:{id,total:amount}},201);
 }else if(path==='/api/reset'){
 await db.batch([db.prepare('DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE owner=?)').bind(owner),db.prepare('DELETE FROM orders WHERE owner=?').bind(owner),...initialProducts.map(p=>db.prepare('UPDATE inventory SET quantity=? WHERE owner=? AND product_id=?').bind(p.stock,owner,p.id))]);
 }else return json({error:'Not found.'},404);
 return json(await getState(db,owner));
 }catch(e){console.error('HydraShop API failure',String(e));return json({error:'The shop could not complete that request. Please try again.'},500)}
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(path.startsWith('/api/'))return api(request,env.DB,request.headers.get('oai-authenticated-user-id'));
 const asset=assets[path==='/'?'/index.html':path];
 if(!asset)return new Response('Not found',{status:404});
 return new Response(Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0)),{headers:{'Content-Type':asset.type,'Cache-Control':path==='/'?'no-cache':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
}};
