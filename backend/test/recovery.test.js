const test = require('node:test');
const assert = require('node:assert/strict');
const {EventEmitter, once} = require('node:events');
const connect = require('../config/db');
const app = require('../server');

test('initial database failures retry with bounded backoff', async () => {
  const waits = [];
  await connect({connection:new EventEmitter(), async connect(){
    if (waits.length < 6) throw new Error('offline');
  }}, async ms => waits.push(ms));
  assert.deepEqual(waits,[2000,4000,8000,16000,30000,30000]);
});

test('unavailable DB blocks health and maintenance until connected', async t => {
  app.locals.checkDB = true;
  const db = require('mongoose').connection;
  const server = app.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(() => { server.close(); delete app.locals.checkDB; });
  const base = 'http://127.0.0.1:'+server.address().port+'/api/';
  assert.equal(db.readyState,0);
  assert.equal((await fetch(base+'health')).status,503);
  assert.equal((await fetch(base+'v1/auth/retention/run',{method:'POST'})).status,503);
  Object.defineProperty(db, 'readyState', {configurable:true, value:1});
  t.after(()=>{delete db.readyState;});
  assert.equal((await fetch(base+'health')).status,200);
});

test('database errors preserve sessions while invalid tokens return 401',async t=>{
  const jwt = require('jsonwebtoken');
  const User = require('../models/User');
  const {protect} = require('../middleware/authMiddleware');
  const old = process.env.JWT_SECRET;
  t.after(()=>{if(old===undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET=old;});
  process.env.JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex');
  t.mock.method(User,'findById',()=>({async select(){throw new Error('offline');}}));
  const check = token => protect({headers:{authorization:'Bearer '+token}},
    {status:code=>({json:()=>code})},()=>assert.fail());
  assert.equal(await check(jwt.sign({id:'sample'},process.env.JWT_SECRET)),503);
  assert.equal(await check('bad'),401);
});
