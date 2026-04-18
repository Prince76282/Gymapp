import "./config/env";
import express, { Express } from "express";
import cors from "cors";
import { errorHandler } from "./middleware/errorHandler";
import authRoutes from "./routes/authRoutes";
import dietRoutes from "./routes/dietRoutes";
import progressRoutes from "./routes/progressRoutes";
import aiRoutes from "./routes/aiRoutes";
import gymRoutes from "./routes/gymRoutes";
import trainerRoutes from "./routes/trainerRoutes";
import workoutRoutes from "./routes/workoutRoutes";
import mealPlanRoutes from "./routes/mealPlanRoutes";
import paymentRequestRoutes from "./routes/paymentRequestRoutes";
import progressPhotoRoutes from "./routes/progressPhotoRoutes";

const app: Express = express();
const isProd = process.env.NODE_ENV === "production";

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = process.env.ALLOWED_ORIGIN
  ? process.env.ALLOWED_ORIGIN.split(",").map((o) => o.trim())
  : ["http://localhost:8081", "http://localhost:3000", "exp://localhost:8081"];

app.use(
  cors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      // Allow requests with no origin (mobile apps, curl, Postman)
      if (!origin) return callback(null, true);
      if (!isProd) return callback(null, true); // dev: allow everything
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`CORS: origin '${origin}' not allowed`));
    },
    credentials: true,
  }),
);

// ── Body parsers ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// ── Request logger (dev only) ─────────────────────────────────────────────────
if (!isProd) {
  app.use((req, _res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
  });
}

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString(), env: process.env.NODE_ENV });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/auth",            authRoutes);
app.use("/api/diet",            dietRoutes);
app.use("/api/progress",        progressRoutes);
app.use("/api/ai",              aiRoutes);
app.use("/api/gym",             gymRoutes);
app.use("/api/trainer",         trainerRoutes);
app.use("/api/workout",         workoutRoutes);
app.use("/api/meal-plans",      mealPlanRoutes);
app.use("/api/payments",        paymentRequestRoutes);
app.use("/api/progress-photos", progressPhotoRoutes);

// ── 404 & error handler ───────────────────────────────────────────────────────
app.use((_req, res) => { res.status(404).json({ error: "Not found" }); });
app.use(errorHandler);

export default app;
