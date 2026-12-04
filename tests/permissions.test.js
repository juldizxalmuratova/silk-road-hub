const db = require('../src/db/pool');
const { request, app, loginAs, newTraveller } = require('./helpers');

afterAll(() => db.pool.end());

const tourBody = {
  title: 'Test tour', country: 'Uzbekistan', days: 2, priceUsd: 100, climate: 'warm',
  familyPolicy: 'both', seasons: ['spring'], isPublished: false,
};

describe('Roles and permissions', () => {
  test('guests get 401 on protected routes', async () => {
    await request(app).post('/api/tours').send(tourBody).expect(401);
    await request(app).get('/api/bookings/mine').expect(401);
    await request(app).get('/api/admin/stats').expect(401);
  });

  test('a traveller cannot create tours or open the admin API (403)', async () => {
    const { agent } = await newTraveller();
    await agent.post('/api/tours').send(tourBody).expect(403);
    await agent.get('/api/admin/stats').expect(403);
  });

  test('an agency can create a tour; a draft is hidden from the public (404)', async () => {
    const agency = await loginAs('advantour@agency.silkroadhub.test');
    const res = await agency.post('/api/tours').send(tourBody).expect(201);
    await request(app).get(`/api/tours/${res.body.tour.id}`).expect(404);
    await agency.get(`/api/tours/${res.body.tour.id}`).expect(200); // the owner still sees it
  });

  test('an agency cannot edit another agency\'s tour (403)', async () => {
    const owner = await loginAs('advantour@agency.silkroadhub.test');
    const created = await owner.post('/api/tours').send(tourBody).expect(201);
    const other = await loginAs('nora.tour@agency.silkroadhub.test');
    await other.put(`/api/tours/${created.body.tour.id}`).send({ ...tourBody, title: 'Stolen' }).expect(403);
  });

  test('a pending agency cannot publish tours until the admin approves it', async () => {
    const agent = request.agent(app);
    const email = `pending.${Date.now()}@example.com`;
    await agent.post('/api/auth/register').send({
      fullName: 'New Agency', email, password: 'SilkRoad#2026', role: 'agency', businessName: 'Test Travel Co',
    }).expect(201);
    await agent.post('/api/tours').send(tourBody).expect(403);

    const { rows } = await db.query('SELECT a.id FROM agencies a JOIN users u ON u.id = a.owner_id WHERE u.email = $1', [email]);
    const admin = await loginAs('admin@silkroadhub.test');
    await admin.patch(`/api/admin/agencies/${rows[0].id}`).send({ status: 'approved' }).expect(200);
    await agent.post('/api/tours').send(tourBody).expect(201);
  });

  test('the admin cannot delete their own account (409)', async () => {
    const admin = await loginAs('admin@silkroadhub.test');
    const me = (await admin.get('/api/auth/me')).body.user;
    await admin.delete(`/api/admin/users/${me.id}`).expect(409);
  });
});
