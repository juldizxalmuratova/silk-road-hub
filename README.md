# Silk Road Hub

A full-stack travel marketplace for Uzbekistan: travellers browse and book tours, request stays with local hosts, pay through a simulated checkout and leave reviews. Agencies and hosts manage their own listings; an admin manages the platform.

**Live URL:** _add after first deploy_
**Module:** UDE5007CM Web Development

## Tech stack
- Frontend: HTML, Bootstrap 5, vanilla JavaScript (fetch API)
- Backend: Node.js, Express
- Database: PostgreSQL
- Auth: bcrypt password hashing, JWT in an httpOnly cookie
- Hosting: Render

## Installation guide
_TODO: prerequisites, clone, `npm install`, create `.env` from `.env.example`, run schema + seed, `npm run dev`._

## User guide
_TODO: how each role (traveller, agency, host, admin) uses the app, with screenshots._

## API documentation
See [`docs/API.md`](docs/API.md).

## Project structure
```
src/          Express app (routes, controllers, middleware, db)
db/           schema.sql and seed.sql
public/       Frontend pages, CSS, JS, images and videos
tests/        Jest + Supertest tests
docs/         API docs, ER diagram, screenshots, report evidence
```

## Credits
The visual design, images and videos are adapted, with permission, from **Silkora**, a hackathon project co-created with Nihola. All application code in this repository was written from scratch for this module. The original design files are kept in `design-reference/` for transparency and are not served by the app.

## AI use
_TODO: list the AI tools used and for what (see report Section 8)._
