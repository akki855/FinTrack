const test=require('node:test');
const assert=require('node:assert/strict');
const app=require('../server');
const validate=require('../transactionFields');
const Expense=require('../models/Expense');
const Income=require('../models/Income');
const {getDashboardData}=require('../controllers/dashboardController');
const XLSX=require('xlsx');

test('positive rupees, trimmed label and leap days',()=>{
  const row={category:' Food ',date:'2024-02-29',amount:'120.50'};
  assert.deepEqual(validate(row,'category'),{category:'Food',date:new Date(row.date),amount:120.5});
  for(const bad of [{amount:0},{amount:-5},{amount:'1.999'},{date:'2025-02-29'},{category:' '}])
    assert.throws(()=>validate({...row,...bad},'category'));
});

test('CORS accepts profile edits and protected endpoints require login',async t=>{
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>server.close());
  const root='http://127.0.0.1:'+server.address().port+'/api/v1/';
  const origin=process.env.CLIENT_URL||'http://localhost:5173';
  const pre=await fetch(root+'auth/profile',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'PATCH'}});
  assert.equal(pre.headers.get('access-control-allow-origin'),origin);
  assert.match(pre.headers.get('access-control-allow-methods'),/PATCH/);
  for(const path of ['dashboard','auth/dues','auth/budget','auth/monthlyReport','income/get','expense/get','auth/notifications'])
    assert.equal((await fetch(root+path)).status,401,path);
});

test('dashboard windows include exactly 30 and 60 Indian calendar days',async t=>{
  const durations=[];
  for(const [model,cents] of [[Income,1010],[Expense,1001]]){
    t.mock.method(model,'aggregate',async()=>[{cents}]);
    t.mock.method(model,'find',filter=>{
      assert.equal(filter.userId,'demo');
      if(filter.date){
        const {$gte,$lt}=filter.date;
        durations.push(($lt-$gte)/86400000);
        assert.equal($lt.toISOString().slice(11),'18:30:00.000Z');
      }
      return {sort(){return this;},limit(){return this;},lean:async()=>[]};
    });
  }
  let data;
  await getDashboardData({user:{_id:'demo'}},{json:d=>{data=d;}});
  assert.deepEqual(durations,[60,30]);
  assert.equal(data.totalBalance,0.09);
});

for(const kind of ['income','expense']){
  test(kind+' export has numeric amount and one readable date column',async t=>{
    const rows=[{amount:123.45,source:'Freelance',category:'Groceries',date:new Date('2026-12-05')}];
    t.mock.method(kind==='income'?Income:Expense,'find',()=>({sort:async()=>rows}));
    let bytes;
    const save=b=>{if(b)bytes=b;};
    const handler=require('../controllers/'+kind+'Controller')[kind==='income'?'downloadIncomeExcel':'downloadExpenseExcel'];
    await handler({user:{_id:'demo'}},{setHeader(){},end:save,send:save});
    //const book=XLSX.read(bytes,{type:'buffer',cellDates:true});

    const book=XLSX.read(bytes,{type:'buffer',cellDates:false});

    const sheet=XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{header:1});
    assert.equal(sheet[0].filter(x=>/date/i.test(x)).length,1);
    assert.ok(sheet[1].includes(123.45));
   // assert.ok(sheet[1].some(x=>x==='2026-12-05'||(x instanceof //Date&&x.toISOString().startsWith('2026-12-05'))));


   const index = sheet[0].findIndex(x => /date/i.test(x));
const value = sheet[1][index];

if (typeof value === 'number') {
    const date = XLSX.SSF.parse_date_code(value);
    assert.deepEqual([date.y, date.m, date.d], [2026, 12, 5]);
} else {
    assert.equal(value, '2026-12-05');
}
  });
}
