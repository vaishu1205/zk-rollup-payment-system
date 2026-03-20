const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  const StubZKVerifier = await hre.ethers.getContractFactory("StubZKVerifier");
  const stubVerifier = await StubZKVerifier.deploy();
  await stubVerifier.waitForDeployment();
  const verifierAddress = await stubVerifier.getAddress();
  console.log("StubZKVerifier deployed to:", verifierAddress);

  const ZKRollupPayments = await hre.ethers.getContractFactory(
    "ZKRollupPayments",
  );
  const zkRollup = await ZKRollupPayments.deploy(verifierAddress);
  await zkRollup.waitForDeployment();
  const rollupAddress = await zkRollup.getAddress();
  console.log("ZKRollupPayments deployed to:", rollupAddress);

  const addRelayerTx = await zkRollup.addRelayer(deployer.address);
  await addRelayerTx.wait();
  console.log("Deployer set as initial relayer:", deployer.address);

  const deploymentsDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const addresses = {
    network: "localhost",
    chainId: 31337,
    rpcUrl: process.env.RPC_URL || "http://hardhat:8545",
    ZKRollupPayments: rollupAddress,
    StubZKVerifier: verifierAddress,
    deployedAt: new Date().toISOString(),
  };

  fs.writeFileSync(
    path.join(deploymentsDir, "addresses.json"),
    JSON.stringify(addresses, null, 2),
  );

  console.log("Deployment addresses written to deployments/addresses.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
