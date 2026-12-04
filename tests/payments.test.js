const db = require('../src/db/pool');
const { request, app, loginAs, newTraveller, futureDate, card } = require('./helpers');

afterAll(() => db.pool.end());

async function publishedTourId() {
  const { body } = await request(app).get('/api/tours?limit=1');
  return body.tours[0].id;
}

describe('Bookings and simulated payments', () => {
  let traveller;
  let booking;

  beforeAll(async () => {
    traveller = (await newTraveller()).agent;
    const res = await traveller.post('/api/bookings')
      .send({ tourId: await publishedTourId(), travelDate: futureDate(40), guests: 2 });
    expect(res.status).toBe(201);
    booking = res.body.booking;
  });

  test('the total is calculated by the server (price x guests)', async () => {
    const { body } = await request(app).get(`/api/tours/${booking.tour.id}`);
    expect(booking.totalUsd).toBe(body.tour.priceUsd * 2);
    expect(booking.status).toBe('pending');
  });

  test('a past travel date is rejected (400)', async () => {
    await traveller.post('/api/bookings')
      .send({ tourId: booking.tour.id, travelDate: '2020-01-01', guests: 1 }).expect(400);
  });

  test('a card number that fails the Luhn check is rejected (400)', async () => {
    const res = await traveller.post('/api/payments')
      .send({ targetType: 'booking', targetId: booking.id, ...card('4242 4242 4242 4241') });
    expect(res.status).toBe(400);
  });

  test('repeated or sequential digits and unknown card types are rejected (400)', async () => {
    for (const number of ['4444 4444 4444 4444', '1234 5678 9012 3456', '7000 0000 0000 0000']) {
      const res = await traveller.post('/api/payments')
        .send({ targetType: 'booking', targetId: booking.id, ...card(number) });
      expect(res.status).toBe(400);
    }
  });

  test('contact details are hidden before payment (409)', async () => {
    await traveller.get(`/api/payments/contact?targetType=booking&targetId=${booking.id}`).expect(409);
  });

  test('the decline test card gives 402 and the booking stays pending', async () => {
    const res = await traveller.post('/api/payments')
      .send({ targetType: 'booking', targetId: booking.id, ...card('4000 0000 0000 0002') });
    expect(res.status).toBe(402);
    expect(res.body.payment.status).toBe('declined');
    const { rows } = await db.query('SELECT status FROM bookings WHERE id = $1', [booking.id]);
    expect(rows[0].status).toBe('pending');
  });

  test('another traveller cannot pay for this booking (403)', async () => {
    const stranger = (await newTraveller()).agent;
    await stranger.post('/api/payments')
      .send({ targetType: 'booking', targetId: booking.id, ...card('4242 4242 4242 4242') }).expect(403);
  });

  test('the success card pays; only the last 4 digits are stored', async () => {
    const res = await traveller.post('/api/payments')
      .send({ targetType: 'booking', targetId: booking.id, ...card('4242 4242 4242 4242') });
    expect(res.status).toBe(201);
    expect(res.body.payment.cardLast4).toBe('4242');
    expect(res.body.payment.cardBrand).toBe('Visa');
    expect(res.body.contact.kind).toBe('agency');
    expect(res.body.contact.email).toMatch(/@/);
    expect(res.body.payment.amountUsd).toBe(booking.totalUsd);
    const { rows } = await db.query('SELECT status FROM bookings WHERE id = $1', [booking.id]);
    expect(rows[0].status).toBe('paid');
  });

  test('after payment only the owner can see the agency contacts', async () => {
    const res = await traveller.get(`/api/payments/contact?targetType=booking&targetId=${booking.id}`).expect(200);
    expect(res.body.contact.name).toBeTruthy();
    expect(res.body.payment.cardLast4).toBe('4242');
    const stranger = (await newTraveller()).agent;
    await stranger.get(`/api/payments/contact?targetType=booking&targetId=${booking.id}`).expect(403);
  });

  test('a paid booking cannot be paid again or cancelled (409)', async () => {
    await traveller.post('/api/payments')
      .send({ targetType: 'booking', targetId: booking.id, ...card('4242 4242 4242 4242') }).expect(409);
    await traveller.patch(`/api/bookings/${booking.id}/cancel`).expect(409);
  });

  test('a review is only allowed after the trip (409 before)', async () => {
    await traveller.post('/api/reviews').send({ bookingId: booking.id, rating: 5 }).expect(409);
  });
});
