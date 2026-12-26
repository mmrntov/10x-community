// Until stage 3 adds sign-in, every request acts as this seed user (specs/stage-2.md).
// The browser never sends a user id, so it cannot act as anyone else.
export const CURRENT_USER_ID = 'seed-u1'
