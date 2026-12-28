// Phusion Passenger's default Node.js startup file.
import { fileURLToPath } from "node:url";
import { startProdServer } from "vinext/server/prod-server";

startProdServer({
  outDir: fileURLToPath(new URL("./dist", import.meta.url)),
  host: "127.0.0.1",
  port: Number(process.env.PORT ?? 3000),
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
