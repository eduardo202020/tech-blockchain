import { config as dotenvConfig } from "dotenv";

dotenvConfig({ path: ".env.local" });
dotenvConfig();

const config = {
    solidity: {
        version: "0.8.23",
        settings: {
            optimizer: {
                enabled: true,
                runs: 200
            }
        }
    },
    networks: {
        tenderly: {
            type: "http",
            url: process.env.NEXT_PUBLIC_RPC_URL || "https://virtual.sepolia.eu.rpc.tenderly.co/f2a1df08-f808-4054-b224-26e38d834311",
            accounts: [
                // Private key de prueba con fondos en Tenderly Virtual TestNet
                "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
                "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
                "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a"
            ],
            chainId: parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || "99911155111"),
            gas: 6000000,
            gasPrice: 20000000000, // 20 gwei
        },
        localhost: {
            type: "http",
            url: "http://127.0.0.1:8545",
            // Use the chainId from the local geth network (defined in genesis.json)
            chainId: 15123,
        }
    },
    paths: {
        sources: "./contracts",
        tests: "./test",
        cache: "./cache",
        artifacts: "./artifacts"
    }
};

export default config;