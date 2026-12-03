# Report evidence checklist

Collect these while building. Save screenshots in `docs/screenshots/` with clear names.

## Section 2 - Networking (LO1)
- [ ] Architecture diagram: browser -> Render (TLS proxy) -> Express -> PostgreSQL
- [ ] DevTools: POST /api/auth/login - 200 (Set-Cookie visible) and 401 (wrong password)
- [ ] DevTools: POST /api/bookings - 201 and 400 (validation) / 401 (no cookie)
- [ ] Request headers: Content-Type, Cookie, Origin; response headers: security headers
- [ ] HTTPS padlock + certificate details of the live site
- [ ] `nslookup` / `dig` of your Render domain
- [ ] CORS config snippet and explanation

## Section 3 - Server environment (LO2)
- [ ] Render: build command, start command, Node version, env vars page (values hidden)
- [ ] `.gitignore` + `.env.example` screenshots
- [ ] pg Pool SSL config snippet
- [ ] helmet / CORS / body limit / rate limit config snippets
- [ ] Response headers screenshot showing helmet headers
- [ ] Rate limit test: 429 response after many login attempts
- [ ] Comparison table: Render vs Nginx + PM2 + Let's Encrypt + UFW

## Section 4 - Database (LO4)
- [ ] ER diagram (dbdiagram.io / draw.io)
- [ ] Normalisation explanation (1NF -> 3NF)
- [ ] Constraint examples (CHECK, UNIQUE, FK ON DELETE)
- [ ] SQL injection attempt screenshot (input `' OR 1=1 --` -> safe result)

## Section 5 - Application
- [ ] Mobile + desktop screenshots of key pages
- [ ] Multimedia: hero video, galleries

## Section 7 - Testing
- [ ] Test plan table
- [ ] `npm test` output screenshot
- [ ] One bug found + fix (commit link)

## Demo
- [ ] Backup video (5-10 min) uploaded
- [ ] Demo accounts for each role written down
