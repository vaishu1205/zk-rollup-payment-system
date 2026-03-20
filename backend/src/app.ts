import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import { runMigrations } from "./db";
import { startRelayer } from "./relayer";
import { startIndexer } from "./indexer";
import routes from "./routes";

dotenv.config();

const app = express();
const PORT = process.env.API_PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(routes);

async function waitForAddresses(maxWait = 60000) {
  const addressesPath =
    process.env.ADDRESSES_PATH || "../deployments/addresses.json";
  const start = Date.now();
  while (Date.now() - start < maxWait) {
    if (fs.existsSync(addressesPath)) {
      console.log("addresses.json found");
      return;
    }
    console.log("Waiting for addresses.json...");
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error("addresses.json not found after waiting");
}

async function start() {
  try {
    await waitForAddresses();
    await runMigrations();
    console.log("Database migrations complete");

    startIndexer();
    startRelayer();

    app.listen(PORT, () => {
      console.log(`Backend server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

start();
