import { ethers } from "ethers";
import fs from "fs";
import path from "path";

const addressesPath =
  process.env.ADDRESSES_PATH ||
  path.join(__dirname, "../../deployments/addresses.json");
export function getAddresses() {
  const raw = fs.readFileSync(addressesPath, "utf-8");
  return JSON.parse(raw);
}

export function getProvider() {
  const addresses = getAddresses();
  return new ethers.JsonRpcProvider(process.env.RPC_URL || addresses.rpcUrl);
}

export function getContract() {
  const addresses = getAddresses();
  const provider = getProvider();

  const abi = [
    "function deposits(address) view returns (uint256)",
    "function currentStateRoot() view returns (bytes32)",
    "function batchCount() view returns (uint256)",
    "function batches(uint256) view returns (bytes32, bytes32, uint256, bytes32, uint256, address)",
    "function deposit() payable",
    "function commitBatch(bytes32, bytes32, uint256, bytes, uint256[]) external",
    "function withdraw(uint256) external",
    "function addRelayer(address) external",
    "function isRelayer(address) view returns (bool)",
    "event Deposited(address indexed user, uint256 amount, uint256 newBalance)",
    "event BatchCommitted(uint256 indexed batchIndex, bytes32 newStateRoot, bytes32 batchHash, uint256 txCount, address relayer)",
    "event Withdrawn(address indexed user, uint256 amount)",
  ];

  return new ethers.Contract(addresses.ZKRollupPayments, abi, provider);
}

export function getRelayerWallet() {
  const provider = getProvider();
  const privateKey = process.env.RELAYER_PRIVATE_KEY || "";
  return new ethers.Wallet(privateKey, provider);
}
