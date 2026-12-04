// Luhn checksum: the standard check digit used by real card numbers.
// It catches typos (a wrong digit or two swapped digits) before any "payment" is attempted.
function isValidLuhn(cardNumber) {
  const digits = String(cardNumber).replace(/\D/g, '');
  if (digits.length < 12 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

module.exports = { isValidLuhn };
