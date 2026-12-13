import { configDotenv } from "dotenv";
import express from "express";
import path, { dirname } from "path";
import { fileURLToPath } from "url";
configDotenv();
export const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

app.use(express.static("public"));

const externalUrl = process.env.RENDER_EXTERNAL_URL ?? undefined;
const port = externalUrl && process.env.PORT ? process.env.PORT : 3000;
const baseURL = externalUrl || `http://localhost:${port}`;
const hostname = externalUrl ? "0.0.0.0" : "127.0.0.1";

app.listen(port, hostname, () => {
  console.log(`Server locally running at ${baseURL}`);
  if (externalUrl) {
    console.log(`External URL: ${externalUrl}`);
  }
});
