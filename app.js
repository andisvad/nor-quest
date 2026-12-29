// Startup entry for cPanel Application Manager / Passenger.
import { resolve } from "node:path";
import { startProdServer } from "vinext/server/prod-server";

process.env.NOR_QUEST_MIGRATIONS_DIR ??= resolve(import.meta.dirname, "drizzle");
const port = Number.parseInt(process.env.PORT ?? "3000", 10);
const host = process.env.HOST ?? "127.0.0.1";
startProdServer({ port, host, outDir: resolve(import.meta.dirname, "dist") })
  .catch(error => { console.error("Nor Quest startup failed:", error); process.exitCode = 1; });
