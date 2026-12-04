// Card number checks used by the payment API (the browser runs the same rules in checkout.js).
const { isValidLuhn } = require('./luhn');

// Card type from the first digits (IIN/BIN ranges). Order matters: the more specific ranges first.
const BRANDS = [
  { brand: 'UzCard',     test: (d) => /^8600/.test(d),                            lengths: [16], cvc: 3 },
  { brand: 'Humo',       test: (d) => /^9860/.test(d),                            lengths: [16], cvc: 3 },
  { brand: 'Mir',        test: (d) => /^220[0-4]/.test(d),                        lengths: [16], cvc: 3 },
  { brand: 'Amex',       test: (d) => /^3[47]/.test(d),                           lengths: [15], cvc: 4 },
  { brand: 'JCB',        test: (d) => /^35(2[89]|[3-8]\d)/.test(d),               lengths: [16], cvc: 3 },
  { brand: 'Mastercard', test: (d) => /^5[1-5]/.test(d) || inRange(d, 4, 2221, 2720), lengths: [16], cvc: 3 },
  { brand: 'Discover',   test: (d) => /^(6011|65)/.test(d),                       lengths: [16], cvc: 3 },
  { brand: 'UnionPay',   test: (d) => /^62/.test(d),                              lengths: [16, 17, 18, 19], cvc: 3 },
  { brand: 'Visa',       test: (d) => /^4/.test(d),                               lengths: [13, 16, 19], cvc: 3 },
];

function inRange(digits, n, min, max) {
  const prefix = Number(digits.slice(0, n));
  return digits.length >= n && prefix >= min && prefix <= max;
}

const listOr = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} or ${a[a.length - 1]}` : String(a[0]));

function detectBrand(digits) {
  return BRANDS.find((b) => b.test(digits)) || null;
}

// "4444 4444 4444 4444", "1234 5678 9012 3456" or "9876 5432 1098 7654" are not real cards
function isWeakNumber(digits) {
  if (/^(\d)\1+$/.test(digits)) return true; // all the same digit
  let up = true;
  let down = true;
  for (let i = 1; i < digits.length; i += 1) {
    const prev = Number(digits[i - 1]);
    const cur = Number(digits[i]);
    if (cur !== (prev + 1) % 10) up = false;
    if (cur !== (prev + 9) % 10) down = false;
  }
  return up || down;
}

// Returns null when the card is fine, otherwise a message for the user
function checkCard(cardNumber, cvc) {
  const digits = String(cardNumber).replace(/\D/g, '');
  if (isWeakNumber(digits)) return { error: 'This is not a real card number (repeated or sequential digits)' };
  const info = detectBrand(digits);
  if (!info) return { error: 'This card type is not supported' };
  if (!info.lengths.includes(digits.length)) return { error: `A ${info.brand} card number has ${listOr(info.lengths)} digits` };
  if (!isValidLuhn(digits)) return { error: 'Card number is not valid' };
  if (String(cvc).length !== info.cvc) return { error: `The ${info.brand} security code has ${info.cvc} digits` };
  return { brand: info.brand };
}

module.exports = { detectBrand, isWeakNumber, checkCard };
