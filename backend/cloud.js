// The public guest service never mounts the classroom login or student directory.
const express = require('express');
const {randomUUID,randomBytes} = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('./db/pool');
const app = express();
const secret = randomBytes(48);
app.disable('x-powered-by');
app.use(express.json({limit:'4kb'}));
app.use(express.static('/app/public'));
app.get('/ping',(_,res)=>res.json({ok:true}));
app.use((req,res,next)=>{
  res.set('Cache-Control','no-store');
  try { req.user = jwt.verify(req.headers.authorization?.slice(7),secret); }
  catch { return res.status(401).json({message:'Guest session expired. Reload to start again.'}); }
  next();
});
app.use('/workouts',require('./workouts/routes'));
app.use('/meals',require('./meals/routes'));
const safe = fn => (req,res,next)=>Promise.resolve(fn(req,res)).catch(next);
app.get('/db-ping',safe(async(_,res)=>res.json({time:(await db.query('SELECT NOW()')).rows[0].now})));
app.get('/goals',safe(async(req,res)=>{
  const rows=await db.query('SELECT type,target FROM goals WHERE user_id=$1 ORDER BY id DESC LIMIT 100',[req.user.sub]);
  res.json({data:rows.rows});
}));
app.post('/goals',safe(async(req,res)=>{
  const {type,target}=req.body||{};
  if(typeof type!=='string'||!type.trim()||type.length>80||!Number.isInteger(target)||target<1||target>10000)
    return res.status(400).json({message:'Use a goal name and a positive whole number up to 10000.'});
  await db.query('INSERT INTO goals(user_id,type,target) VALUES($1,$2,$3)',[req.user.sub,type,target]);
  res.status(201).json({data:{type,target}});
}));
const gateway=express();
let credits=200;
setInterval(()=>{credits=200},60000).unref();
gateway.use((req,res,next)=>{
  if(req.method==='POST' && --credits<0)return res.status(429).json({message:'Retry in a minute.'});
  next();
});
gateway.post('/guest',(_,res)=>res.set('Cache-Control','no-store').json({
  token:jwt.sign({sub:randomUUID()},secret,{expiresIn:'1h'})
}));
gateway.use(app);
gateway.use((err,req,res,next)=>res.status(400).json({message:'Request failed.'}));
async function start(){
  await db.query("CREATE TABLE IF NOT EXISTS goals(id SERIAL PRIMARY KEY,user_id TEXT,type TEXT,target INTEGER,created_at TIMESTAMP DEFAULT NOW())");
  setInterval(async()=>{
    try{for(const t of ['workouts','goals','meals'])await db.query("DELETE FROM "+t+" WHERE created_at < NOW() - interval '1 hour'")}
    catch{console.warn('Cleanup delayed')}
  },60000).unref();
  gateway.listen(process.env.PORT||8080);
}
start().catch(()=>process.exit(1));
