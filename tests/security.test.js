const db = require('../src/db/pool');
const { request, app, loginAs } = require('./helpers');

afterAll(() => db.pool.end());

describe('Security', () => {
  test('security headers are set by helmet (CSP, nosniff, frame protection)', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['content-security-policy']).toMatch(/default-src 'self'/);
    expect(res.headers['content-security-policy']).toMatch(/frame-ancestors 'none'/);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers).not.toHaveProperty('x-powered-by');
  });

  test('SQL injection in a search box is treated as plain text', async () => {
    const res = await request(app).get('/api/tours').query({ q: "x' OR '1'='1'; DROP TABLE tours; --" });
    expect(res.status).toBe(200);
    expect(res.body.tours).toHaveLength(0);
    const { rows } = await db.query('SELECT COUNT(*)::int AS n FROM tours');
    expect(rows[0].n).toBeGreaterThan(0); // the table is still there
  });

  test('HTML in user input is stored as text, not run (escaped later by esc() in the browser)', async () => {
    const agency = await loginAs('advantour@agency.silkroadhub.test');
    const xss = '<img src=x onerror=alert(1)>';
    const res = await agency.post('/api/tours').send({
      title: `XSS ${xss}`, country: 'Uzbekistan', days: 1, priceUsd: 10, climate: 'warm',
      familyPolicy: 'both', seasons: [], isPublished: false,
    });
    expect(res.status).toBe(201);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body.tour.title).toContain(xss);
  });

  test('a forged JWT is rejected (401)', async () => {
    const fake = 'eyJhbGciOiJIUzI1NiJ9.eyJpZCI6MSwicm9sZSI6ImFkbWluIn0.invalidsignature';
    await request(app).get('/api/admin/stats').set('Cookie', `token=${fake}`).expect(401);
  });

  test('bad ids, broken JSON and huge bodies get clean 4xx errors', async () => {
    await request(app).get('/api/tours/abc').expect(400);
    await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":').expect(400);
    await request(app).post('/api/auth/login').send({ email: 'a@b.co', password: 'x'.repeat(20000) }).expect(413);
    const res = await request(app).get('/api/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Not found');
  });
});
