// Which saved payment details count when looking for users who share one
// (Register Users "Shared Info" + row colours, Withdrawal Request flag + list).
//
// Users sometimes type a placeholder into a payment field ("0000000000", "No",
// "Not available", "-", ...). Matching on those links hundreds of unrelated
// people, so a value only counts when it could really be a payment detail:
//
//   account_number            digits only, at least 8 of them
//   upi_id, phone_pay,        a phone number (at least 10 digits; spaces, "-" and
//   g_pay, paytm              "+" are allowed) or a UPI-style id (text@text)
//
// and, for every field, not a dummy: a single repeated character ("0000000000",
// "-", "99999") or a run of consecutive digits ("1234567890", "0987654321").
//
// Values are still compared as they were saved; this only decides whether a
// value is worth comparing. The SQL builder and the JS check follow the same rule.

const PAYMENT_ID_COLUMNS = ["account_number", "upi_id", "phone_pay", "g_pay", "paytm"];

// Digit runs a dummy number is cut from (counting up, counting down, wrapping at 9/0).
const ASCENDING_DIGITS = "012345678901234567890123456789";
const DESCENDING_DIGITS = "987654321098765432109876543210";

// ---- SQL: a condition that is true when `expr` (a column such as "ua1.paytm") holds a real value
const sqlTrimmed = (expr) => `TRIM(${expr})`;
const sqlSeparatorsRemoved = (expr) => `REPLACE(REPLACE(REPLACE(${sqlTrimmed(expr)}, ' ', ''), '-', ''), '+', '')`;
const sqlNotRepeated = (expr) => `REPLACE(${sqlTrimmed(expr)}, LEFT(${sqlTrimmed(expr)}, 1), '') <> ''`;
const sqlNotConsecutive = (expr) =>
  `LOCATE(${sqlSeparatorsRemoved(expr)}, '${ASCENDING_DIGITS}') = 0 AND LOCATE(${sqlSeparatorsRemoved(expr)}, '${DESCENDING_DIGITS}') = 0`;
const sqlAccountLike = (expr) => `${sqlTrimmed(expr)} REGEXP '^[0-9]{8,}$'`;
const sqlPhoneLike = (expr) => `${sqlSeparatorsRemoved(expr)} REGEXP '^[0-9]{10,}$'`;
const sqlUpiLike = (expr) => `${sqlTrimmed(expr)} REGEXP '^[^@]+@[^@]+$'`;

function realPaymentValueSql(column, expr = column) {
  const kind = column === "account_number"
    ? sqlAccountLike(expr)
    : `(${sqlPhoneLike(expr)} OR ${sqlUpiLike(expr)})`;
  return `(${expr} IS NOT NULL AND ${sqlTrimmed(expr)} <> '' AND ${sqlNotRepeated(expr)} AND ${sqlNotConsecutive(expr)} AND ${kind})`;
}

// ---- JS: the same rule for values already in memory
function isRealPaymentValue(column, value) {
  const text = String(value ?? "").trim();
  if (!text) return false;
  if ([...text].every((ch) => ch === text[0])) return false;

  const withoutSeparators = text.replace(/[ +-]/g, "");
  if (ASCENDING_DIGITS.includes(withoutSeparators) || DESCENDING_DIGITS.includes(withoutSeparators)) return false;

  if (column === "account_number") return /^[0-9]{8,}$/.test(text);

  return /^[0-9]{10,}$/.test(withoutSeparators) || /^[^@]+@[^@]+$/.test(text);
}

module.exports = { PAYMENT_ID_COLUMNS, realPaymentValueSql, isRealPaymentValue };
