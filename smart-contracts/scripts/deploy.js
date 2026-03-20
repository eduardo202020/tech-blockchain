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
    console.log("🚀 Iniciando deploy del contrato VerifiableCredentials...");

    const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;
    const privateKey = process.env.DEPLOYER_PRIVATE_KEY || "";

    if (!rpcUrl) {
        throw new Error("Falta NEXT_PUBLIC_RPC_URL en .env.local");
    }

    const provider = new ethers.JsonRpcProvider(rpcUrl);
    let deployer;

    if (privateKey && privateKey.trim() !== "") {
        const normalizedPrivateKey = privateKey.startsWith("0x") ? privateKey : `0x${privateKey}`;
        deployer = new ethers.Wallet(normalizedPrivateKey, provider);
        console.log("📍 Deploying con la cuenta (from private key):", deployer.address);
    } else {
        // No private key provided: try to use the first unlocked account via provider.getSigner()
        try {
            deployer = provider.getSigner();
            const addr = await deployer.getAddress();
            console.log("📍 Deploying con la cuenta (unlocked via RPC):", addr);
        } catch (e) {
            throw new Error("No DEPLOYER_PRIVATE_KEY provided and no unlocked account available via RPC");
        }
    }

    // Obtener el balance del deployer
    const deployerAddress = typeof deployer.getAddress === 'function' ? await deployer.getAddress() : deployer.address;
    const balance = await provider.getBalance(deployerAddress);
    console.log("💰 Balance de la cuenta:", ethers.formatEther(balance), "ETH");

    // Deploy del contrato
    console.log("📝 Desplegando VerifiableCredentials...");
    const artifactPath = path.join(__dirname, "../artifacts/contracts/VerifiableCredentials.sol/VerifiableCredentials.json");

    if (!fs.existsSync(artifactPath)) {
        throw new Error("No se encontró el artifact del contrato. Ejecuta primero: npm run compile");
    }

    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, deployer);

    console.log("⏳ Desplegando contrato...");
    const contract = await factory.deploy();

    await contract.waitForDeployment();
    const contractAddress = await contract.getAddress();

    console.log("✅ Contrato desplegado en:", contractAddress);

    // Guardar información de deployment
    const deploymentInfo = {
        contractAddress: contractAddress,
        deployerAddress: deployer.address,
        network: rpcUrl.includes("tenderly") ? "tenderly" : "localhost",
        timestamp: new Date().toISOString(),
        transactionHash: contract.deploymentTransaction()?.hash,
        abi: artifact.abi
    };

    // Crear carpeta deployments si no existe
    const deploymentsDir = path.join(__dirname, "../deployments");
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    // Guardar información de deployment
    const deploymentPath = path.join(deploymentsDir, "VerifiableCredentials.json");
    fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));

    console.log("📄 Información de deployment guardada en:", deploymentPath);

    // Verificar que el contrato funciona
    try {
        const owner = await contract.owner();
        console.log("🔐 Owner del contrato:", owner);

        const stats = await contract.getStats();
        console.log("📊 Estadísticas iniciales:", {
            totalCredentials: stats[0].toString(),
            totalIssuers: stats[1].toString(),
            activeCredentials: stats[2].toString()
        });
    } catch (error) {
        console.warn("⚠️ No se pudieron verificar las funciones del contrato:", error.message);
    }

    console.log("🎉 Deploy completado exitosamente!");

    return {
        contractAddress,
        contract,
        deploymentInfo
    };
}

// Ejecutar solo si es llamado directamente
if (import.meta.url === `file://${process.argv[1]}`) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error("❌ Error durante el deploy:", error);
            process.exit(1);
        });
}

export { main as deploy };