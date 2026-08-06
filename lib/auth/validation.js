const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export function validateSignup({ name, email, password } = {}) {
  const errors = {};

  if (typeof name !== "string" || name.trim().length === 0) {
    errors.name = "Name is required.";
  }
  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  return { ok: Object.keys(errors).length === 0, errors };
}
