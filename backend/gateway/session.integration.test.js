const request = require('supertest');
process.env.DATABASE_URL = '';
process.env.JWT_SECRET = 'integration-only';
const { app, validateBody } = require('./index');
const pool = require('./db');

afterAll(async () => pool.end());

test('goal validation identifies each missing field and stops execution', () => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  validateBody(['type', 'target'])({body:{}}, res, next);
  expect(res.status).toHaveBeenCalledWith(400);
  expect(res.json).toHaveBeenCalledWith({message:'Missing required fields', missing:['type','target']});
  expect(next).not.toHaveBeenCalled();
});

async function login(username) {
  const {body} = await request(app).get('/auth/pitt/callback').query({username, code:'demo'}).expect(200);
  expect(body.student.pitt_sub).toBe(body.user.sub);
  return 'Bearer ' + body.accessToken;
}

test('login, workout persistence and student isolation through the gateway', async () => {
  await request(app).get('/workouts').expect(401);
  await request(app).get('/auth/pitt/callback').expect(400);
  const a = await login('alex');
  const b = await login('river');
  const workout = {date:'2025-04-08',type:'Cardio',exercise:'Rowing',duration:20,intensity:'Medium'};
  await request(app).post('/workouts').set('Authorization',a).send({...workout,duration:0}).expect(400);
  await request(app).post('/workouts').set('Authorization',a).send(workout).expect(201);
  const first = await request(app).get('/workouts').set('Authorization',a).expect(200);
  expect(first.body.data).toMatchObject([{exercise:'Rowing',duration:20,user_id:'pitt-alex'}]);
  const other = await request(app).get('/workouts').set('Authorization',b).expect(200);
  expect(other.body.data).toEqual([]);
});

test('meal creation stores the signed-in subject and ignores a supplied owner', async () => {
  const token = await login('sage');
  await request(app).post('/meals').set('Authorization', token)
    .send({date:'2025-05-01',mealType:'Lunch',name:'Soup',user_id:'another'}).expect(201);
  const {rows} = await pool.query('SELECT user_id, name FROM meals');
  expect(rows).toEqual([{user_id:'pitt-sage',name:'Soup'}]);
});
