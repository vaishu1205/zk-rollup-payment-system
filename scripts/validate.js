const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

const results = [];
let passed = 0;
let failed = 0;

function recordResult(test, status, detail) {
  results.push({ test, status, detail });
  if (status === "pass") {
    passed++;
    console.log(`[PASS] ${test}: ${detail}`);
  } else {
    failed++;
    console.log(`[FAIL] ${test}: ${detail}`);
  }
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pollUntil(fn, timeout = 60000, interval = 3000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const result = await fn();
    if (result) return result;
    await sleep(interval);
  }
  return null;
}

async function main() {
  const addressesPath = path.join(__dirname, "../deployments/addresses.json");
  const addresses = JSON.parse(fs.readFileSync(addressesPath, "utf-8"));

  const API_URL = process.env.API_URL || "http://localhost:4000";
  const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";

  const provider = new ethers.JsonRpcProvider(RPC_URL);

  const USER_A_PRIVATE_KEY =
    process.env.USER_A_PRIVATE_KEY ||
    "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
  const USER_A_ADDRESS =
    process.env.USER_A_ADDRESS || "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
  const USER_B_ADDRESS =
    process.env.USER_B_ADDRESS || "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";

  const abi = [
    "function deposits(address) view returns (uint256)",
    "function currentStateRoot() view returns (bytes32)",
    "function batchCount() view returns (uint256)",
    "function deposit() payable",
  ];

  const userWallet = new ethers.Wallet(USER_A_PRIVATE_KEY, provider);
  const contract = new ethers.Contract(
    addresses.ZKRollupPayments,
    abi,
    userWallet,
  );

  try {
    const tx = await contract.deposit({
      value: ethers.parseEther("0.5"),
    });
    await tx.wait();
    recordResult("Deposit 0.5 ETH", "pass", `Tx hash: ${tx.hash}`);
  } catch (err) {
    recordResult("Deposit 0.5 ETH", "fail", err.message);
  }

  const depositIndexed = await pollUntil(async () => {
    try {
      const res = await fetch(`${API_URL}/deposits/${USER_A_ADDRESS}`);
      const data = await res.json();
      if (BigInt(data.balanceWei) > 0n) return data;
    } catch (_) {}
    return null;
  }, 30000);

  if (depositIndexed) {
    recordResult(
      "Deposit indexed by API",
      "pass",
      `Balance: ${depositIndexed.balanceEth} ETH`,
    );
  } else {
    recordResult(
      "Deposit indexed by API",
      "fail",
      "Deposit not indexed within 30s",
    );
  }

  let validIntentId = null;
  try {
    const amountWei = ethers.parseEther("0.1").toString();
    const res = await fetch(`${API_URL}/intents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fromAddress: USER_A_ADDRESS,
        toAddress: USER_B_ADDRESS,
        amountWei,
      }),
    });
    const data = await res.json();
    if (res.status === 201 && data.intentId) {
      validIntentId = data.intentId;
      recordResult(
        "Submit valid intent",
        "pass",
        `Intent ID: ${validIntentId}`,
      );
    } else {
      recordResult(
        "Submit valid intent",
        "fail",
        `Status: ${res.status}, Body: ${JSON.stringify(data)}`,
      );
    }
  } catch (err) {
    recordResult("Submit valid intent", "fail", err.message);
  }

  try {
    const amountWei = ethers.parseEther("999").toString();
    const res = await fetch(`${API_URL}/intents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fromAddress: USER_A_ADDRESS,
        toAddress: USER_B_ADDRESS,
        amountWei,
      }),
    });
    const data = await res.json();
    if (res.status === 400 && data.error === "Insufficient on-chain deposit") {
      recordResult(
        "Reject invalid intent (insufficient balance)",
        "pass",
        `Correctly rejected with 400`,
      );
    } else {
      recordResult(
        "Reject invalid intent (insufficient balance)",
        "fail",
        `Status: ${res.status}, Body: ${JSON.stringify(data)}`,
      );
    }
  } catch (err) {
    recordResult(
      "Reject invalid intent (insufficient balance)",
      "fail",
      err.message,
    );
  }

  const batchProcessed = await pollUntil(async () => {
    try {
      const res = await fetch(`${API_URL}/state`);
      const data = await res.json();
      if (data.batchCount > 0) return data;
    } catch (_) {}
    return null;
  }, 60000);

  if (batchProcessed) {
    recordResult(
      "Relayer processes batch",
      "pass",
      `Batch count: ${batchProcessed.batchCount}`,
    );
  } else {
    recordResult(
      "Relayer processes batch",
      "fail",
      "Batch not processed within 60s",
    );
  }

  if (validIntentId) {
    const intentUpdated = await pollUntil(async () => {
      try {
        const res = await fetch(`${API_URL}/intents?address=${USER_A_ADDRESS}`);
        const data = await res.json();
        const intent = data.intents.find((i) => i.id === validIntentId);
        if (
          intent &&
          (intent.status === "batched" || intent.status === "committed")
        ) {
          return intent;
        }
      } catch (_) {}
      return null;
    }, 30000);

    if (intentUpdated) {
      recordResult(
        "Intent status updated to batched/committed",
        "pass",
        `Status: ${intentUpdated.status}`,
      );
    } else {
      recordResult(
        "Intent status updated to batched/committed",
        "fail",
        "Intent status not updated within 30s",
      );
    }
  }

  try {
    const res = await fetch(`${API_URL}/batches`);
    const data = await res.json();
    if (
      res.status === 200 &&
      Array.isArray(data.batches) &&
      data.batches.length > 0
    ) {
      recordResult(
        "Batches endpoint returns data",
        "pass",
        `Found ${data.batches.length} batch(es)`,
      );

      const batchIndex = data.batches[0].batch_index;
      const detailRes = await fetch(`${API_URL}/batches/${batchIndex}`);
      const detailData = await detailRes.json();
      if (detailRes.status === 200 && detailData.batch) {
        recordResult(
          "Batch detail endpoint returns data",
          "pass",
          `Batch index: ${batchIndex}, Intents: ${detailData.intents.length}`,
        );
      } else {
        recordResult(
          "Batch detail endpoint returns data",
          "fail",
          `Status: ${detailRes.status}`,
        );
      }
    } else {
      recordResult(
        "Batches endpoint returns data",
        "fail",
        `Status: ${res.status}, Batches: ${JSON.stringify(data)}`,
      );
    }
  } catch (err) {
    recordResult("Batches endpoint returns data", "fail", err.message);
  }

  const report = { passed, failed, results };
  fs.writeFileSync(
    path.join(__dirname, "../validation_report.json"),
    JSON.stringify(report, null, 2),
  );

  console.log(`\nValidation complete: ${passed} passed, ${failed} failed`);
  console.log("Report written to validation_report.json");
}

main().catch((err) => {
  console.error("Validation script error:", err);
  process.exit(1);
});
