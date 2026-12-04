// Runs before every test file (see "jest.setupFiles" in package.json).
// The tests create users, bookings and payments, so they must NEVER touch the live database.
require('dotenv').config({ quiet: true });

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl) {
  throw new Error('TEST_DATABASE_URL is missing in .env (use the Neon "test" branch connection string)');
}
if (testUrl === process.env.DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL must be a different database from DATABASE_URL');
}
process.env.DATABASE_URL = testUrl; // pool.js reads this when it is first required
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-at-least-32-characters-long';
