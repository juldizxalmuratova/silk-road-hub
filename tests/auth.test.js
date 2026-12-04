const db = require('../src/db/pool');
const { request, app, PASSWORD, unique, newTraveller } = require('./helpers');

afterAll(() => db.pool.end());

describe('Authentication', () => {
  test('register creates a traveller and sets an httpOnly JWT cookie', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ fullName: 'Aziza Test', email: `aziza.${unique()}@example.com`, password: PASSWORD, role: 'traveller' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('traveller');
    expect(res.body.user).not.toHaveProperty('passwordHash');
    const cookie = res.headers['set-cookie'].join(';');
    expect(cookie).toMatch(/token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
  });

  test('the same email cannot register twice (409)', async () => {
    const { email } = await newTraveller();
    const res = await request(app).post('/api/auth/register')
      .send({ fullName: 'Copy', email, password: PASSWORD, role: 'traveller' });
    expect(res.status).toBe(409);
  });

  test('invalid email, weak password and unknown role are rejected (400)', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ fullName: 'X', email: 'not-an-email', password: '123', role: 'admin' });
    expect(res.status).toBe(400);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['fullName', 'email', 'password', 'role']));
  });

  test('wrong password gives 401 with a generic message', async () => {
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'traveller@silkroadhub.test', password: 'wrong-password' });
    expect(res.status).toBe(401);
    expect(res.body.error).not.toMatch(/password is wrong|no such user/i);
  });

  test('passwords are stored as bcrypt hashes, never as plain text', async () => {
    const { email } = await newTraveller();
    const { rows } = await db.query('SELECT password_hash FROM users WHERE email = $1', [email]);
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$12\$/);
    expect(rows[0].password_hash).not.toContain(PASSWORD);
  });

  test('/me returns the user when logged in and null after logout', async () => {
    const { agent, email } = await newTraveller();
    expect((await agent.get('/api/auth/me')).body.user.email).toBe(email);
    await agent.post('/api/auth/logout').expect(200);
    expect((await agent.get('/api/auth/me')).body.user).toBeNull();
  });
});
