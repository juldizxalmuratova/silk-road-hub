const db = require('../src/db/pool');
const { loginAs, newTraveller } = require('./helpers');

afterAll(() => db.pool.end());

describe('Event ticket capacity', () => {
  let eventId;

  beforeAll(async () => {
    const agency = await loginAs('advantour@agency.silkroadhub.test');
    const res = await agency.post('/api/events').send({
      title: 'Tiny test workshop', category: 'Craft', city: 'Bukhara', startsAt: '2027-05-01T10:00:00Z',
      hours: 2, priceUsd: 20, capacity: 3, isPublished: true,
    });
    expect(res.status).toBe(201);
    eventId = res.body.event.id;
  });

  test('tickets are sold until the event is full, then 409', async () => {
    const a = (await newTraveller()).agent;
    const b = (await newTraveller()).agent;
    await a.post(`/api/events/${eventId}/bookings`).send({ tickets: 2 }).expect(201);
    const tooMany = await b.post(`/api/events/${eventId}/bookings`).send({ tickets: 2 });
    expect(tooMany.status).toBe(409);
    expect(tooMany.body.error).toMatch(/1 ticket/);
    await b.post(`/api/events/${eventId}/bookings`).send({ tickets: 1 }).expect(201);
    await b.post(`/api/events/${eventId}/bookings`).send({ tickets: 1 }).expect(409); // sold out
  });

  test('two buyers at the same moment cannot oversell the last seats', async () => {
    const agency = await loginAs('advantour@agency.silkroadhub.test');
    const created = await agency.post('/api/events').send({
      title: 'Race test', category: 'Food', city: 'Khiva', startsAt: '2027-05-02T10:00:00Z',
      hours: 1, priceUsd: 10, capacity: 1, isPublished: true,
    });
    const buyers = await Promise.all([newTraveller(), newTraveller(), newTraveller()]);
    const results = await Promise.all(buyers.map(({ agent }) =>
      agent.post(`/api/events/${created.body.event.id}/bookings`).send({ tickets: 1 })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1); // FOR UPDATE row lock
  });
});

describe('Craft market orders', () => {
  let product;

  beforeAll(async () => {
    const seller = await loginAs('chorsu.bazaar.ceramics.row@shop.silkroadhub.test');
    const res = await seller.post('/api/products').send({
      title: 'Test bowl', category: 'Ceramics', priceUsd: 15, stock: 3, isPublished: true,
    });
    expect(res.status).toBe(201);
    product = res.body.product;
  });

  test('ordering more than the stock is refused (409)', async () => {
    const { agent } = await newTraveller();
    const res = await agent.post('/api/orders')
      .send({ items: [{ productId: product.id, quantity: 5 }], deliveryMethod: 'pickup' });
    expect(res.status).toBe(409);
  });

  test('an order reduces stock and the price comes from the database', async () => {
    const { agent } = await newTraveller();
    const res = await agent.post('/api/orders')
      .send({ items: [{ productId: product.id, quantity: 2, priceUsd: 0.01 }], deliveryMethod: 'hotel' });
    expect(res.status).toBe(201);
    expect(res.body.order.totalUsd).toBe(30); // the fake priceUsd sent by the client is ignored
    const { rows } = await db.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(rows[0].stock).toBe(1);
  });

  test('a seller cannot place orders (403)', async () => {
    const seller = await loginAs('chorsu.bazaar.ceramics.row@shop.silkroadhub.test');
    await seller.post('/api/orders')
      .send({ items: [{ productId: product.id, quantity: 1 }], deliveryMethod: 'pickup' }).expect(403);
  });
});
