/**
 * The admin password, or '' when it is not configured. There is no fallback
 * value on purpose: this repo is public, so a default would be a known password.
 */
export function adminPassword(): string {
  return import.meta.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || '';
}

export function isAdminPassword(supplied?: string | null): boolean {
  const expected = adminPassword();
  return Boolean(expected) && supplied === expected;
}
