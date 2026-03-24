export const ADMIN_SESSION_COOKIE = "velon_admin_session";
export const DEV_MOCK_SESSION_COOKIE = "velon_dev_session";

/** Max age for signed cookies (seconds). */
export const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export const SESSION_COOKIE_BASE = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
};
