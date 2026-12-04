const request = require('supertest');
const app = require('../src/app');

const PASSWORD = 'SilkRoad#2026'; // password of every seed account
const unique = () => `${Date.now()}${Math.floor(Math.random() * 1e6)}`;

// A supertest "agent" keeps cookies between requests, like a browser does
async function loginAs(email) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`Login failed for ${email}: ${res.status}`);
  return agent;
}

async function newTraveller() {
  const agent = request.agent(app);
  const email = `test.${unique()}@example.com`;
  const res = await agent.post('/api/auth/register')
    .send({ fullName: 'Test Traveller', email, password: PASSWORD, role: 'traveller' });
  if (res.status !== 201) throw new Error(`Register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, email, user: res.body.user };
}

function futureDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const card = (number) => ({ cardNumber: number, expiry: '12/30', cvc: '123', cardholder: 'Test Traveller' });

module.exports = { request, app, PASSWORD, unique, loginAs, newTraveller, futureDate, card };
