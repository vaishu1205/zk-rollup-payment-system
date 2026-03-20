import { Router, Request, Response } from "express";
import { ethers } from "ethers";
import pool from "./db";
import { getContract, getAddresses } from "./contract";

const router = Router();

router.post("/intents", async (req: Request, res: Response) => {
  try {
    const { fromAddress, toAddress, amountWei } = req.body;

    if (!fromAddress || !toAddress || !amountWei) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const contract = getContract();
    const balance = await contract.deposits(fromAddress);

    if (BigInt(balance) < BigInt(amountWei)) {
      return res.status(400).json({ error: "Insufficient on-chain deposit" });
    }

    const result = await pool.query(
      `INSERT INTO payment_intents (from_address, to_address, amount_wei, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING *`,
      [fromAddress.toLowerCase(), toAddress.toLowerCase(), amountWei],
    );

    const intent = result.rows[0];
    return res.status(201).json({
      intentId: intent.id,
      status: intent.status,
      fromAddress: intent.from_address,
      toAddress: intent.to_address,
      amountWei: intent.amount_wei,
      createdAt: intent.created_at,
    });
  } catch (err) {
    console.error("POST /intents error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/intents", async (req: Request, res: Response) => {
  try {
    const { address, status } = req.query;
    let query = "SELECT * FROM payment_intents WHERE 1=1";
    const params: any[] = [];

    if (address) {
      params.push(
        Array.isArray(address)
          ? (address[0] as string).toLowerCase()
          : (address as string).toLowerCase(),
      );
      query += ` AND from_address = $${params.length}`;
    }

    if (status) {
      params.push(Array.isArray(status) ? status[0] : (status as string));
      query += ` AND status = $${params.length}`;
    }

    query += " ORDER BY created_at DESC";

    const result = await pool.query(query, params);
    return res.status(200).json({ intents: result.rows });
  } catch (err) {
    console.error("GET /intents error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/batches", async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      "SELECT * FROM batches ORDER BY batch_index ASC",
    );
    return res.status(200).json({ batches: result.rows });
  } catch (err) {
    console.error("GET /batches error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/batches/:batchIndex", async (req: Request, res: Response) => {
  try {
    const batchIndex = parseInt(req.params["batchIndex"] as string, 10);
    const batchResult = await pool.query(
      "SELECT * FROM batches WHERE batch_index = $1",
      [batchIndex],
    );

    if (batchResult.rows.length === 0) {
      return res.status(404).json({ error: "Batch not found" });
    }

    const batch = batchResult.rows[0];
    const intentsResult = await pool.query(
      "SELECT * FROM payment_intents WHERE batch_id = $1",
      [batch.id],
    );

    return res.status(200).json({ batch, intents: intentsResult.rows });
  } catch (err) {
    console.error("GET /batches/:batchIndex error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/deposits/:address", async (req: Request, res: Response) => {
  try {
    const { address } = req.params;
    const contract = getContract();
    const balance = await contract.deposits(address);
    const balanceWei = balance.toString();
    const balanceEth = ethers.formatEther(balance);

    return res.status(200).json({ address, balanceWei, balanceEth });
  } catch (err) {
    console.error("GET /deposits/:address error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/state", async (req: Request, res: Response) => {
  try {
    const contract = getContract();
    const addresses = getAddresses();
    const currentStateRoot = await contract.currentStateRoot();
    const batchCount = await contract.batchCount();

    return res.status(200).json({
      currentStateRoot,
      batchCount: Number(batchCount),
      contractAddress: addresses.ZKRollupPayments,
    });
  } catch (err) {
    console.error("GET /state error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
