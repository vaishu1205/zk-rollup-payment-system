import { ethers } from "ethers";
import pool from "./db";
import { getContract, getRelayerWallet, getAddresses } from "./contract";

const BATCH_INTERVAL_MS = 15000;
const MAX_INTENTS_PER_BATCH = 10;

async function processBatch() {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT * FROM payment_intents WHERE status = 'pending' ORDER BY created_at ASC LIMIT $1`,
      [MAX_INTENTS_PER_BATCH],
    );

    const intents = result.rows;
    if (intents.length === 0) {
      return;
    }

    console.log(`[RELAYER] Found ${intents.length} pending intents`);

    const intentIds = intents.map((i: any) => i.id);
    const encoded = ethers.solidityPacked(
      intentIds.map(() => "bytes32"),
      intentIds.map((id: string) => ethers.keccak256(ethers.toUtf8Bytes(id))),
    );
    const batchHash = ethers.keccak256(encoded);

    const contract = getContract();
    const currentStateRoot = await contract.currentStateRoot();
    const newStateRoot = ethers.keccak256(
      ethers.solidityPacked(
        ["bytes32", "bytes32"],
        [currentStateRoot, batchHash],
      ),
    );

    const wallet = getRelayerWallet();
    const contractWithSigner = contract.connect(wallet) as any;

    const proof = ethers.toUtf8Bytes("stub-proof");
    const publicInputs: bigint[] = [];

    const tx = await contractWithSigner.commitBatch(
      newStateRoot,
      batchHash,
      intents.length,
      proof,
      publicInputs,
    );

    const receipt = await tx.wait();
    console.log(`[RELAYER] Batch committed. TxHash: ${receipt.hash}`);

    const addresses = getAddresses();
    const batchCountResult = await contract.batchCount();
    const batchIndex = Number(batchCountResult) - 1;

    await client.query("BEGIN");

    const batchInsert = await client.query(
      `INSERT INTO batches (batch_index, old_state_root, new_state_root, batch_hash, tx_count, relayer_address, tx_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        batchIndex,
        currentStateRoot,
        newStateRoot,
        batchHash,
        intents.length,
        wallet.address,
        receipt.hash,
      ],
    );

    const batchId = batchInsert.rows[0].id;

    await client.query(
      `UPDATE payment_intents SET status = 'batched', batch_id = $1, updated_at = NOW()
       WHERE id = ANY($2::uuid[])`,
      [batchId, intentIds],
    );

    await client.query("COMMIT");
    console.log(`[RELAYER] Batch index ${batchIndex} saved to DB`);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("[RELAYER] Error processing batch:", err);

    try {
      const intentIds = (
        await pool.query(
          `SELECT id FROM payment_intents WHERE status = 'pending' ORDER BY created_at ASC LIMIT $1`,
          [MAX_INTENTS_PER_BATCH],
        )
      ).rows.map((r: any) => r.id);

      if (intentIds.length > 0) {
        await pool.query(
          `UPDATE payment_intents SET status = 'failed', updated_at = NOW()
           WHERE id = ANY($1::uuid[])`,
          [intentIds],
        );
      }
    } catch (updateErr) {
      console.error("[RELAYER] Failed to mark intents as failed:", updateErr);
    }
  } finally {
    client.release();
  }
}

export function startRelayer() {
  console.log("[RELAYER] Starting relayer worker...");
  setInterval(async () => {
    await processBatch();
  }, BATCH_INTERVAL_MS);
}
