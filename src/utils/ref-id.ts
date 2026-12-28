/**
 * A slip's transaction reference in one standard form, so the same slip always gives the
 * same refId and the duplicate check (unique userId + refId) catches it.
 *
 * Reading a photo can't always tell look-alike characters apart: the same slip has come back
 * as "8lfJ" and "8IfJ". So letters are uppercased and the look-alikes merged: I, L and 1
 * become 1, and O becomes 0. Two real references differing only in those characters
 * would be taken as one, which is far less likely than one slip read two ways.
 *
 * Returns null for anything that isn't a plausible reference.
 */
export function normalizeRefId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const compact = raw.replace(/[\s-]+/g, "").toUpperCase();
  if (!/^[A-Z0-9]{4,64}$/.test(compact)) return null;
  return compact.replace(/[IL]/g, "1").replace(/O/g, "0");
}
