export const cookieConfig = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
};

export const pkceConfig = {
  ...cookieConfig,
  path: "/api/callback",
  maxAge: 60 * 10,
};