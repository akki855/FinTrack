const test=require('node:test'),assert=require('node:assert/strict');
const db=require('mongoose');
const {bills,local,budget,respond}=require('../routes/assistantInsights');
const {buildForAssistant}=require('../routes/budget');
const bill={name:'EMI',first:'2026-01-31',count:3,paid:1,cents:12345};
test('Recurring bills clamp dates and ignore completed loans',()=>{
 assert.match(bills([bill],'2026-02-27','tomorrow'),/28 · EMI · ₹123.45/);
 assert.match(bills([bill],'2026-03-01','overdue'),/₹123.45/);
 assert.match(bills([bill],'2026-03-01','monthlyDues'),/03-31/);
 assert.match(bills([{...bill,paid:3}],'2026-03-01','upcoming'),/\(0\)/);
 assert.match(bills([{...bill,paid:0,count:0}],'2026-04-01','overdue'),/\(3\)/);
});
test('Budget carry-forward, paise, category caps and daily share',()=>{
 const plan=buildForAssistant('2026-02',[{month:'2026-01',limit:100000,categories:[{name:'Food',limit:25000}]}],[{category:'food',date:new Date('2026-02-11'),amount:300}]);
 assert.match(budget(plan,'budget',2,false),/Food · ₹50 over/);
 assert.match(budget(plan,'daily',2,false),/₹350 across/);
 assert.match(budget({...plan,spent:120000},'daily',1,false),/share ₹0/);
 assert.match(budget(plan,'budget',2,true),/unavailable/);
});
test('Common questions work locally',()=>{
 for(const [q,i] of [['How much budget is remaining?','budget'],['Which category is over budget?','overBudget'],['How much can I spend daily this month?','daily'],['Which bills are due tomorrow?','tomorrow'],['How much do I need to pay this month?','monthlyDues'],['Which transactions will be deleted soon?','expiring'],['Show protected transactions','protected'],['What is in Trash?','trash'],['combined financial summary','overview']])assert.equal(local(q).intent,i);
 assert.equal(local('largest expense last month'),null);
});
test('Owner filters, IST rollover, totals and data status with mock records',async t=>{
 const uid=new db.Types.ObjectId(),now=Date.parse('2026-02-28T18:31Z');
 const model=db.models.RetentionPolicy||db.model('RetentionPolicy',new db.Schema({months:Number}));
 t.mock.method(model,'findById',id=>{assert.equal(id,uid);return {lean:async()=>({months:6})}});
 const due=db.model('FinDue');
 t.mock.method(due,'distinct',(k,f)=>{assert.equal(f.userId,uid);return []});
 const seen=[];
 for(const name of ['Income','Expense','FinDue','MonthlyBudget']){
  const m=db.model(name);
  t.mock.method(m,'find',f=>{
    assert.equal(f.userId,uid);seen.push(f);
    const rows={Income:[{amount:100}],Expense:[{category:'Bus',amount:20,date:new Date('2026-03-01'),dueDay:20515,trashed:new Date('2026-03-01')}],FinDue:[bill],MonthlyBudget:[{month:'2026-03',limit:5000}]}[name];
    return {select(){return this},limit(){return this},sort(){return this},lean:async()=>name==='Income'&&f.archive===null?[]:rows};
  });
  t.mock.method(m,'countDocuments',async f=>{assert.equal(f.userId,uid);return name==='Expense'?1:0});
 }
 const result=await respond(uid,'overview','current',now);
 assert.match(result.label,/2026-03/);assert.match(result.answer,/Net savings ₹80/);assert.match(result.answer,/Remaining ₹30/);
 for(const intent of ['protected','trash','expiring'])assert.match((await respond(uid,intent,'current',now)).answer,/Bus/);
 assert.ok(seen.some(f=>f.$or));assert.ok(seen.some(f=>f.stage));assert.ok(seen.some(f=>f.trashed?.$ne===null));
});
test('Assistant API requires login and ignores a supplied owner ID',async t=>{
 const express=require('express'),app=express(),jwt=require('jsonwebtoken');
 const uid=new db.Types.ObjectId(),old=process.env.JWT_SECRET;
 process.env.JWT_SECRET=require('node:crypto').randomBytes(32).toString('hex');
 t.after(()=>{if(old===undefined)delete process.env.JWT_SECRET;else process.env.JWT_SECRET=old});
 t.mock.method(db.model('User'),'findById',id=>({select:async()=>id===String(uid)?{_id:uid}:null}));
 const tom=new Date(Date.now()+19800000+86400000).toISOString().slice(0,10);
 t.mock.method(db.model('FinDue'),'find',filter=>{
  assert.equal(filter.userId,uid);
  return {select(){return this},lean:async()=>[{first:tom,paid:0,count:1,cents:4500,name:'Phone'}]};
 });
 app.use(express.json(),require('../routes/assistant'));
 const server=app.listen(0,'127.0.0.1');t.after(()=>server.close());
 await require('node:events').once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port;
 const ask=headers=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify({question:'Which bills are due tomorrow?',userId:'someone-else'})});
 assert.equal((await ask({})).status,401);
 const res=await ask({Authorization:'Bearer '+jwt.sign({id:String(uid)},process.env.JWT_SECRET)});
 assert.equal(res.status,200);assert.match((await res.json()).answer,/Phone · ₹45/);
});
