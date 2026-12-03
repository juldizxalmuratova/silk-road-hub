-- =====================================================================
-- Silk Road Hub - database schema (PostgreSQL)
-- 15 tables in 5 modules: accounts, tours, stays, events, market + payments.
-- Run the whole file at once: BEGIN/COMMIT makes it all-or-nothing.
-- Hosts are not a role: any traveller who lists a homestay is a host.
-- =====================================================================

BEGIN;

CREATE TABLE users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'traveller'
                CHECK (role IN ('traveller', 'agency', 'seller', 'admin')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE agencies (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id    INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  name        VARCHAR(150) NOT NULL,
  phone       VARCHAR(30),
  telegram    VARCHAR(50),
  status      VARCHAR(20) NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sellers (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id    INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  shop_name   VARCHAR(150) NOT NULL,
  phone       VARCHAR(30),
  city        VARCHAR(100),
  status      VARCHAR(20) NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tours (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  agency_id      INTEGER NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  title          VARCHAR(200) NOT NULL,
  country        VARCHAR(100) NOT NULL,
  days           INTEGER NOT NULL CHECK (days BETWEEN 1 AND 90),
  price_usd      NUMERIC(10,2) NOT NULL CHECK (price_usd > 0),
  climate        VARCHAR(20) NOT NULL DEFAULT 'moderate'
                 CHECK (climate IN ('warm', 'moderate', 'cold')),
  family_policy  VARCHAR(20) NOT NULL DEFAULT 'both'
                 CHECK (family_policy IN ('both', 'family', 'adults')),
  description    TEXT,
  image_url      TEXT,
  is_published   BOOLEAN NOT NULL DEFAULT false,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tour_seasons (
  tour_id  INTEGER NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
  season   VARCHAR(10) NOT NULL
           CHECK (season IN ('spring', 'summer', 'autumn', 'winter')),
  PRIMARY KEY (tour_id, season)
);

-- ===== STAYS: any traveller can become a host by listing a homestay =====
CREATE TABLE homestays (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  host_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title            VARCHAR(150) NOT NULL,
  country          VARCHAR(100) NOT NULL,
  city             VARCHAR(100) NOT NULL,
  room_type        VARCHAR(30) NOT NULL
                   CHECK (room_type IN ('private_room', 'apartment', 'traditional_house',
                                        'yurt', 'cabin', 'family_guest_room')),
  price_per_night  NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (price_per_night BETWEEN 0 AND 50),
  max_guests       INTEGER NOT NULL DEFAULT 2 CHECK (max_guests BETWEEN 1 AND 30),
  description      TEXT,
  image_url        TEXT,
  is_active        BOOLEAN NOT NULL DEFAULT true,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE stay_requests (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  homestay_id   INTEGER NOT NULL REFERENCES homestays(id) ON DELETE RESTRICT,
  traveller_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  arrival_date  DATE NOT NULL,
  nights        INTEGER NOT NULL CHECK (nights BETWEEN 1 AND 30),
  guests        INTEGER NOT NULL CHECK (guests BETWEEN 1 AND 30),
  message       TEXT,
  host_reply    TEXT,
  status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ===== TOUR BOOKINGS AND REVIEWS =====
CREATE TABLE bookings (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  traveller_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tour_id       INTEGER NOT NULL REFERENCES tours(id) ON DELETE RESTRICT,
  travel_date   DATE NOT NULL,
  guests        INTEGER NOT NULL CHECK (guests BETWEEN 1 AND 8),
  total_usd     NUMERIC(10,2) NOT NULL CHECK (total_usd >= 0),
  status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'paid', 'completed', 'cancelled')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reviews (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id  INTEGER NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ===== EVENTS: created by approved agencies =====
CREATE TABLE events (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  agency_id     INTEGER NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  title         VARCHAR(200) NOT NULL,
  category      VARCHAR(20) NOT NULL
                CHECK (category IN ('Food', 'Craft', 'Culture', 'Festival', 'Adventure')),
  city          VARCHAR(100) NOT NULL,
  starts_at     TIMESTAMPTZ NOT NULL,
  hours         NUMERIC(4,1) NOT NULL CHECK (hours > 0),
  price_usd     NUMERIC(10,2) NOT NULL CHECK (price_usd > 0),
  capacity      INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 1000),
  description   TEXT,
  image_url     TEXT,
  is_published  BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE event_bookings (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id      INTEGER NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
  traveller_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tickets       INTEGER NOT NULL CHECK (tickets BETWEEN 1 AND 8),
  total_usd     NUMERIC(10,2) NOT NULL CHECK (total_usd >= 0),
  status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'paid', 'cancelled')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ===== MARKET =====
CREATE TABLE products (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  seller_id     INTEGER NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  title         VARCHAR(200) NOT NULL,
  category      VARCHAR(30) NOT NULL
                CHECK (category IN ('Ceramics', 'Textiles', 'Jewelry', 'Food', 'Other')),
  price_usd     NUMERIC(10,2) NOT NULL CHECK (price_usd > 0),
  stock         INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  description   TEXT,
  image_url     TEXT,
  is_published  BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE orders (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  buyer_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_usd        NUMERIC(10,2) NOT NULL CHECK (total_usd >= 0),
  delivery_method  VARCHAR(10) NOT NULL CHECK (delivery_method IN ('pickup', 'hotel')),
  delivery_note    TEXT,
  status           VARCHAR(20) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'paid', 'ready', 'completed', 'cancelled')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
  order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity    INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  unit_price  NUMERIC(10,2) NOT NULL CHECK (unit_price > 0),  -- price at time of purchase
  PRIMARY KEY (order_id, product_id)
);

-- ===== PAYMENTS (simulation): each payment belongs to exactly ONE purchase =====
CREATE TABLE payments (
  id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id        INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
  stay_request_id   INTEGER REFERENCES stay_requests(id) ON DELETE CASCADE,
  event_booking_id  INTEGER REFERENCES event_bookings(id) ON DELETE CASCADE,
  order_id          INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  amount_usd        NUMERIC(10,2) NOT NULL CHECK (amount_usd > 0),
  card_last4        CHAR(4) NOT NULL CHECK (card_last4 ~ '^[0-9]{4}$'),
  status            VARCHAR(20) NOT NULL CHECK (status IN ('succeeded', 'declined')),
  transaction_ref   VARCHAR(40) NOT NULL UNIQUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT payments_exactly_one_target
    CHECK (num_nonnulls(booking_id, stay_request_id, event_booking_id, order_id) = 1)
);

-- ===== INDEXES on foreign keys (PostgreSQL does not create these automatically) =====
CREATE INDEX idx_tours_agency           ON tours(agency_id);
CREATE INDEX idx_homestays_host         ON homestays(host_id);
CREATE INDEX idx_stay_requests_homestay ON stay_requests(homestay_id);
CREATE INDEX idx_stay_requests_traveller ON stay_requests(traveller_id);
CREATE INDEX idx_bookings_traveller     ON bookings(traveller_id);
CREATE INDEX idx_bookings_tour          ON bookings(tour_id);
CREATE INDEX idx_events_agency          ON events(agency_id);
CREATE INDEX idx_event_bookings_event   ON event_bookings(event_id);
CREATE INDEX idx_event_bookings_traveller ON event_bookings(traveller_id);
CREATE INDEX idx_products_seller        ON products(seller_id);
CREATE INDEX idx_orders_buyer           ON orders(buyer_id);
CREATE INDEX idx_order_items_product    ON order_items(product_id);

COMMIT;
