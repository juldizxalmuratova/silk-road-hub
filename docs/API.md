# Silk Road Hub - API documentation

Base URL: `https://<your-app>.onrender.com/api`
Auth: JWT in an httpOnly cookie named `token` (set by `/auth/login`).
All bodies are JSON. Errors return `{ "error": "message", "details": [...] }`.

Fill in each endpoint as you build it: request body, example response, status codes.

## Auth
| Method | URI | Access | Success | Errors |
|---|---|---|---|---|
| POST | /auth/register | public | 201 | 400, 409 |
| POST | /auth/login | public | 200 + cookie | 400, 401, 429 |
| POST | /auth/logout | logged in | 200 | 401 |
| GET | /auth/me | logged in | 200 | 401 |

## Categories
| GET | /categories | public | 200 | |

## Tours
| Method | URI | Access | Success | Errors |
|---|---|---|---|---|
| GET | /tours?city=&category=&q=&page= | public | 200 | 400 |
| GET | /tours/:id | public | 200 | 404 |
| POST | /tours | agency, admin | 201 | 400, 401, 403 |
| PUT | /tours/:id | owner agency, admin | 200 | 400, 401, 403, 404 |
| DELETE | /tours/:id | owner agency, admin | 204 | 401, 403, 404 |

## Host stays
| Method | URI | Access | Success | Errors |
|---|---|---|---|---|
| GET | /stays?city=&guests= | public | 200 | |
| GET | /stays/:id | public | 200 | 404 |
| POST | /stays | host, admin | 201 | 400, 401, 403 |
| PUT | /stays/:id | owner host, admin | 200 | 400, 401, 403, 404 |
| DELETE | /stays/:id | owner host, admin | 204 | 401, 403, 404 |
| POST | /stays/:id/requests | traveller | 201 | 400, 401 |
| PATCH | /stays/requests/:id/status | owner host | 200 | 400, 403 |

## Bookings (tours)
| POST | /bookings | traveller | 201 | 400, 401 |
| GET | /bookings/me | traveller | 200 | 401 |
| GET | /bookings/agency | agency | 200 | 401, 403 |
| PATCH | /bookings/:id/status | owner agency, admin | 200 | 400, 403 |
| DELETE | /bookings/:id | owner traveller (cancel while pending) | 204 | 403, 409 |

## Payments (simulation)
| POST | /payments | traveller (owner of booking / stay request) | 201 | 400, 401, 403, 409 |
| GET | /payments/me | traveller | 200 | 401 |

Simulation rules: card number checked with Luhn; only the last 4 digits are stored; card ending `0002` is declined (402) to demonstrate the failure path.

## Reviews
| GET | /tours/:id/reviews | public | 200 | 404 |
| POST | /tours/:id/reviews | traveller with a completed booking | 201 | 400, 401, 403, 409 |
| PUT | /reviews/:id | author | 200 | 400, 403 |
| DELETE | /reviews/:id | author, admin | 204 | 403 |

## Admin
| GET | /admin/users | admin | 200 | 401, 403 |
| PATCH | /admin/users/:id/role | admin | 200 | 400, 403 |
| GET | /admin/stats | admin | 200 | 401, 403 |
