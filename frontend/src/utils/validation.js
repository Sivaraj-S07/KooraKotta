// Shared validation helpers. Keeping these in one place ensures the exact
// same rules are used everywhere a mobile number is collected or checked.

// Exactly 10 digits, numeric only — no spaces, dashes, parentheses, or "+".
export const MOBILE_REGEX = /^[0-9]{10}$/;

/**
 * Strips every non-digit character and truncates to a maximum of 10 digits.
 * Safe to call on every keystroke (onChange) so the field can never even
 * contain more than 10 digits or any non-numeric character.
 */
export function sanitizeMobileInput(value) {
  return String(value ?? "")
    .replace(/\D/g, "")
    .slice(0, 10);
}

/**
 * Returns a human-readable validation message for a mobile number, or an
 * empty string if it's valid. Distinguishes "too short" from "not numeric"
 * so the guest gets a precise, actionable message.
 */
export function validateMobile(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "Mobile number is required.";
  const digitsOnly = raw.replace(/\D/g, "");
  if (digitsOnly.length !== raw.length) {
    return "Mobile number must contain digits only.";
  }
  if (digitsOnly.length < 10) {
    return `Enter a valid 10-digit mobile number (${digitsOnly.length}/10 digits).`;
  }
  if (digitsOnly.length > 10) {
    return "Mobile number cannot be more than 10 digits.";
  }
  return "";
}
