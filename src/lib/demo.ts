// Demo mode, shared by every feature. A demo visitor is an anonymous better-auth user of
// their own, filled with made-up expenses (see features/demo). Their data is separate from
// every real account because every query already filters by userId.

/** The most expenses a demo account may hold, so a visitor can't fill the database. */
export const DEMO_MAX_EXPENSES = 500;

/**
 * True for a demo visitor. Anything that costs money or reaches outside the app, such as
 * reading slips with the Claude API, must check this and refuse.
 */
export function isDemoUser(user: { isAnonymous?: boolean | null }): boolean {
  return user.isAnonymous === true;
}
