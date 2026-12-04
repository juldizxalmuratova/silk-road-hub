-- Data fix: the same country was stored as "Turkey" (tours) and "Türkiye" (homestays),
-- so filters and the destinations count treated them as two countries.
-- Use the official name "Türkiye" everywhere.
UPDATE tours     SET country = 'Türkiye' WHERE country = 'Turkey';
UPDATE homestays SET country = 'Türkiye' WHERE country = 'Turkey';
