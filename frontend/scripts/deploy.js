import { config as dotenvConfig } from "dotenv";
import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenvConfig({ path: ".env.local" });
dotenvConfig();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
    console.log("🚀 Iniciando deploy del contrato VerifiableCredentials (RPC + ethers)...");

    const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;
    const privateKey = process.env.DEPLOYER_PRIVATE_KEY;

    if (!rpcUrl) {
        throw new Error("Falta NEXT_PUBLIC_RPC_URL en .env.local");
    }

    if (!privateKey) {
        throw new Error("Falta DEPLOYER_PRIVATE_KEY en .env.local");
    }

    const normalizedPrivateKey = privateKey.startsWith("0x") ? privateKey : `0x${privateKey}`;
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const deployer = new ethers.Wallet(normalizedPrivateKey, provider);

    // Obtener el signatario para el deploy
    console.log("📍 Deploying con la cuenta:", deployer.address);

    // Obtener el balance del deployer
    const balance = await provider.getBalance(deployer.address);
    console.log("💰 Balance de la cuenta:", ethers.formatEther(balance), "ETH");

    // Deploy del contrato
    console.log("📝 Desplegando VerifiableCredentials...");
    const artifactPath = path.join(__dirname, "../artifacts/contracts/VerifiableCredentials.sol/VerifiableCredentials.json");
    if (!fs.existsSync(artifactPath)) {
        throw new Error("No se encontró el artifact del contrato. Ejecuta primero: npm run compile");
    }

    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, deployer);
    const contract = await factory.deploy();

    await contract.waitForDeployment();
    const contractAddress = await contract.getAddress();

    console.log("✅ VerifiableCredentials desplegado en:", contractAddress);

    // Verificar que el deployer es el owner
    const owner = await contract.owner();
    console.log("👤 Owner del contrato:", owner);
    console.log("🔑 Es el deployer el owner?", owner.toLowerCase() === deployer.address.toLowerCase());

    // Obtener información inicial del contrato
    try {
        const stats = await contract.getStats();
        console.log("📊 Statistics iniciales:");
        console.log("   - Total Credentials:", stats[0].toString());
        console.log("   - Total Issuers:", stats[1].toString());
        console.log("   - Active Credentials:", stats[2].toString());

        // Verificar que el deployer está como issuer autorizado
        const issuerInfo = await contract.issuers(deployer.address);
        console.log("🏢 Issuer info del deployer:");
        console.log("   - Name:", issuerInfo.name);
        console.log("   - Department:", issuerInfo.department);
        console.log("   - Position:", issuerInfo.position);
        console.log("   - Is Authorized:", issuerInfo.isAuthorized);
    } catch (error) {
        console.log("⚠️  Error obteniendo stats iniciales:", error);
    }

    // Actualizar el archivo de configuración del contrato
    const configPath = path.join(__dirname, "../src/config/contract.ts");

    try {
        let configContent = fs.readFileSync(configPath, 'utf8');

        // Reemplazar la dirección del contrato
        configContent = configContent.replace(
            /export const VERIFIABLE_CREDENTIALS_ADDRESS = '0x[0-9a-fA-F]{40}'/,
            `export const VERIFIABLE_CREDENTIALS_ADDRESS = '${contractAddress}'`
        );

        fs.writeFileSync(configPath, configContent);
        console.log("📝 Archivo de configuración actualizado:", configPath);
    } catch (error) {
        console.log("⚠️  Error actualizando configuración:", error);
        console.log("📋 Por favor actualiza manualmente la dirección en src/config/contract.ts:");
        console.log(`   VERIFIABLE_CREDENTIALS_ADDRESS = '${contractAddress}'`);
    }

    // Crear archivo con información del deployment
    const deploymentInfo = {
        contractAddress: contractAddress,
        deployer: deployer.address,
        deployedAt: new Date().toISOString(),
        network: "tenderly-virtual-testnet",
        chainId: process.env.NEXT_PUBLIC_CHAIN_ID || "99911155111",
        txHash: contract.deploymentTransaction()?.hash || ""
    };

    const deploymentsPath = path.join(__dirname, "../deployments");
    if (!fs.existsSync(deploymentsPath)) {
        fs.mkdirSync(deploymentsPath, { recursive: true });
    }

    fs.writeFileSync(
        path.join(deploymentsPath, "VerifiableCredentials.json"),
        JSON.stringify(deploymentInfo, null, 2)
    );

    console.log("🎉 Deploy completado exitosamente!");
    console.log("📋 Información del deployment guardada en deployments/VerifiableCredentials.json");
    console.log("\n🔗 Dirección del contrato para usar:", contractAddress);
}

// Ejecutar el script
main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Error en el deployment:", error);
        process.exit(1);
    });