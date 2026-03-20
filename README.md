# ZK Rollup Payment System

A full-stack ZK-Rollup-inspired payment system with Solidity smart contracts, Node.js backend, PostgreSQL indexer, and Flutter wallet.

## Architecture

- **Smart Contracts**: Solidity contracts deployed via Hardhat
- **Relayer**: Node.js background worker that batches transactions on-chain
- **Indexer**: Event listener that indexes on-chain events to PostgreSQL
- **REST API**: Express.js API for frontend communication
- **Flutter Wallet**: Cross-platform web wallet UI

## Prerequisites

- Docker Desktop
- Docker Compose

## Quick Start

```bash
docker-compose up --build
```

Services will start in this order:

1. `hardhat` - Local Ethereum node on port 8545
2. `postgres` - PostgreSQL database on port 5432
3. `deployer` - Deploys contracts and writes addresses.json
4. `backend` - REST API on port 4000
5. `flutter` - Web wallet on port 8080

## Access

| Service        | URL                   |
| -------------- | --------------------- |
| Flutter Wallet | http://localhost:8080 |
| Backend API    | http://localhost:4000 |
| Hardhat Node   | http://localhost:8545 |

## API Endpoints

| Method | Endpoint             | Description               |
| ------ | -------------------- | ------------------------- |
| GET    | /state               | Rollup contract state     |
| GET    | /deposits/:address   | User deposit balance      |
| POST   | /intents             | Submit payment intent     |
| GET    | /intents             | List payment intents      |
| GET    | /batches             | List all batches          |
| GET    | /batches/:batchIndex | Batch detail with intents |

## Validation

Run the end-to-end validation script:

```bash
node scripts/validate.js
```

Results are saved to `validation_report.json`.

## Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

## Project Structure

```
├── contracts/
│   ├── interfaces/IZKVerifier.sol
│   ├── StubZKVerifier.sol
│   └── ZKRollupPayments.sol
├── backend/
│   ├── src/
│   │   ├── app.ts
│   │   ├── db.ts
│   │   ├── contract.ts
│   │   ├── routes.ts
│   │   ├── relayer.ts
│   │   └── indexer.ts
│   └── migrations/
│       └── 001_initial_schema.sql
├── flutter_app/
│   └── lib/
│       ├── main.dart
│       ├── services/api_service.dart
│       └── screens/
├── scripts/
│   ├── deploy.js
│   └── validate.js
├── deployments/
│   └── addresses.json
├── docker-compose.yml
└── .env.example
```

## Test Accounts (Hardhat)

- **Relayer/Deployer**: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
- **User A**: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`
- **User B**: `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC`
