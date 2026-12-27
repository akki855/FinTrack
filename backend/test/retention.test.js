const test=require('node:test'),assert=require('node:assert/strict');
const app=require('../server');
const {step,expiry,day}=require('../routes/retention').rules;
const row={createdAt:new Date('2026-01-10'),date:new Date('2025-01-01')};
const due=day(new Date('2026-07-10'));
test('Backdating, clamped dates, IST midnight',()=>{
 assert.equal(expiry(row,6),due);
 assert.equal(expiry({...row,date:new Date('2026-08-31')},6),day(new Date('2027-02-28')));
 assert.equal(day(new Date('2026-07-09T18:30Z')),due);
});
test('Never skip warnings even after downtime',()=>{
 assert.equal(step(row,6,due-6),null);
 assert.equal(step(row,6,due-5),5);
 assert.equal(step(row,6,due+90),5);
 assert.equal(step({...row,stage:5,dueDay:due},6,due-3),3);
 assert.equal(step({...row,stage:3,dueDay:due},6,due-1),1);
 assert.equal(step({...row,stage:1,dueDay:due},6,due),'trash');
});
test('Off, protected, missing timestamp, Trash and summaries are skipped',()=>{
 assert.equal(step(row,0,due),null);
 for(const x of [{keep:true},{archive:'2026-01'},{trashed:new Date()},{manual:true},{createdAt:null}])
 assert.equal(step({...row,...x},6,due),null);
});
test('Management, export and maintenance routes reject anonymous calls',async t=>{
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));t.after(()=>server.close());
 const root='http://127.0.0.1:'+server.address().port+'/api/v1/auth/retention';
 for(const [suffix,method,status] of [['','GET',401],['/excel','GET',401],['','PUT',401],['/change','POST',401],['/run','POST',403]])
 assert.equal((await fetch(root+suffix,{method})).status,status);
});
