import "dotenv/config";

export const config = {
  port: Number(process.env.PORT || 1234),
  apiUrl: (process.env.API_URL || "http://127.0.0.1:8000").replace(/\/$/, ""),
  jwtSecret: process.env.JWT_SECRET || "papertrail-dev-secret-change-me",
  internalSecret: process.env.COLLAB_INTERNAL_SECRET || "papertrail-collab-internal",
  revalidateMs: Number(process.env.COLLAB_REVALIDATE_MS || 15000),
  allowedOrigins: (process.env.COLLAB_ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};
