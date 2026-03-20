import pool from "./db";
import { getContract, getProvider } from "./contract";

export async function startIndexer() {
  console.log("[INDEXER] Starting event indexer...");

  const contract = getContract();
  const provider = getProvider();

  let lastBlock = await provider.getBlockNumber();
  console.log(`[INDEXER] Starting from block ${lastBlock}`);

  setInterval(async () => {
    try {
      const currentBlock = await provider.getBlockNumber();
      if (currentBlock <= lastBlock) return;

      const depositFilter = contract.filters.Deposited();
      const depositEvents = await contract.queryFilter(
        depositFilter,
        lastBlock + 1,
        currentBlock,
      );

      for (const event of depositEvents) {
        try {
          const args = (event as any).args;
          const user = args[0];
          const amount = args[1];
          const receipt = await provider.getTransactionReceipt(
            event.transactionHash,
          );

          await pool.query(
            `INSERT INTO deposits (user_address, amount_wei, tx_hash, block_number)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT DO NOTHING`,
            [
              user.toLowerCase(),
              amount.toString(),
              event.transactionHash,
              event.blockNumber,
            ],
          );
          console.log(
            `[INDEXER] Deposit indexed for ${user}: ${amount.toString()} wei`,
          );
        } catch (err) {
          console.error("[INDEXER] Error indexing deposit:", err);
        }
      }

      const batchFilter = contract.filters.BatchCommitted();
      const batchEvents = await contract.queryFilter(
        batchFilter,
        lastBlock + 1,
        currentBlock,
      );

      for (const event of batchEvents) {
        try {
          const args = (event as any).args;
          const batchIndex = Number(args[0]);
          const newStateRoot = args[1];
          const batchHash = args[2];
          const txCount = Number(args[3]);
          const relayer = args[4];

          await pool.query(
            `INSERT INTO batches (batch_index, new_state_root, batch_hash, tx_count, relayer_address, committed_at, tx_hash)
             VALUES ($1, $2, $3, $4, $5, NOW(), $6)
             ON CONFLICT (batch_index) DO UPDATE SET committed_at = NOW(), tx_hash = $6`,
            [
              batchIndex,
              newStateRoot,
              batchHash,
              txCount,
              relayer.toLowerCase(),
              event.transactionHash,
            ],
          );
          console.log(
            `[INDEXER] BatchCommitted indexed: batchIndex=${batchIndex}`,
          );
        } catch (err) {
          console.error("[INDEXER] Error indexing batch:", err);
        }
      }

      const withdrawFilter = contract.filters.Withdrawn();
      const withdrawEvents = await contract.queryFilter(
        withdrawFilter,
        lastBlock + 1,
        currentBlock,
      );

      for (const event of withdrawEvents) {
        const args = (event as any).args;
        console.log(
          `[WITHDRAW] address=${args[0]} amount=${args[1].toString()}`,
        );
      }

      lastBlock = currentBlock;
    } catch (err) {
      console.error("[INDEXER] Polling error:", err);
    }
  }, 3000);

  console.log("[INDEXER] Polling for on-chain events every 3s...");
}
