import "./tracing/api";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import "../drizzle/relations";
import standingsRoutes from "./modules/standings/standings.routes";
import matchRoutes from "./modules/matches/matches.routes";
import h2hRoutes from "./modules/h2h/h2h.routes";
import teamStatsRoutes from "./modules/teamstats/teamstats.routes";
import teamsRoutes from "./modules/teams/teams.routes";
import squadRoutes from "./modules/squads/squads.routes";
import searchRoutes from "./modules/search/search.routes";
import meRoutes from "./modules/me/me.routes";
import pickemRoutes from "./modules/pickem/pickem.routes";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { startMetrics } from "./lib/metrics";
import { recordRequestMetrics } from "./middleware/metrics";
import { db } from "./lib/db";

const app = express();
app.set("trust proxy", 1);
app.use(recordRequestMetrics);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/standings", standingsRoutes);
app.use("/matches", matchRoutes);
app.use("/h2h", h2hRoutes);
app.use("/teamstats", teamStatsRoutes);
app.use("/teams", teamsRoutes);
app.use("/squad", squadRoutes);
app.use("/search", searchRoutes);
app.use("/me", meRoutes);
app.use("/pickem", pickemRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = env.PORT;
const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startMetrics("api");
});

const SHUTDOWN_TIMEOUT_MS = 10_000;
let isShuttingDown = false;

// Stops new connections and resolves once the requests in progress have finished
function closeServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`${signal} received, shutting down`);

  // Don't let one stuck request block a deploy
  setTimeout(() => {
    console.error("Shutdown timed out, exiting anyway");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  try {
    await closeServer();
    await db.$client.end();
    console.log("Shutdown complete");
    process.exit(0);
  } catch (error) {
    console.error("Shutdown error", error);
    process.exit(1);
  }
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT")); // Ctrl-C locally
