import "express-async-errors";
import dotenv from "dotenv";
dotenv.config();

import express, { Request, Response, NextFunction } from "express";
import cors, { CorsOptions } from "cors";
import authRouter from "./routes/auth";
import metricsRouter from "./routes/metrics";
import aiGuidanceRouter from "./routes/aiGuidance";
import consultationsRouter from "./routes/consultations";

const app = express();

// Restrict CORS to the origins listed in CORS_ORIGIN (comma-separated). If unset,
// fall back to permissive (all origins) for local development.
const corsOrigins = process.env.CORS_ORIGIN
  ?.split(",")
  .map((o) => o.trim())
  .filter(Boolean);
const corsOptions: CorsOptions = corsOrigins?.length ? { origin: corsOrigins } : {};

app.use(cors(corsOptions));
app.use(express.json());

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/api/auth", authRouter);
app.use("/api/metrics", metricsRouter);
app.use("/api/ai-guidance", aiGuidanceRouter);
app.use("/api/consultations", consultationsRouter);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err: Error & { statusCode?: number }, _req: Request, res: Response, _next: NextFunction) => {
  const status = err.statusCode ?? 500;
  if (status >= 500) console.error(err);
  // Never leak internal error details (Prisma messages, stack hints) to clients.
  // Only client-error (4xx) messages, which are intentional, are returned.
  res.status(status).json({
    error: status >= 500 ? "Internal server error" : err.message ?? "Request failed",
  });
});

const PORT = process.env.PORT ?? 3000;
app.listen(PORT, () => {
  console.log(`Doctor-Child backend listening on port ${PORT}`);
});

export default app;
