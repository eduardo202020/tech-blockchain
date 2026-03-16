// Configuración de la cadena Tenderly Virtual TestNet
import { defineChain } from 'viem';

export const techlabTestnet = defineChain({
    id: parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || '99911155111'),
    name: process.env.NEXT_PUBLIC_NETWORK_NAME || 'TechLab TestNet',
    nativeCurrency: {
        decimals: 18,
        name: 'Ether',
        symbol: 'ETH',
    },
    rpcUrls: {
        default: {
            http: [process.env.NEXT_PUBLIC_RPC_URL || ''],
            webSocket: process.env.NEXT_PUBLIC_WSS_RPC_URL ? [process.env.NEXT_PUBLIC_WSS_RPC_URL] : undefined,
        },
    },
    blockExplorers: {
        default: {
            name: 'Tenderly',
            url: process.env.NEXT_PUBLIC_BLOCK_EXPLORER_URL || 'https://dashboard.tenderly.co/explorer',
        },
    },
    testnet: true,
});

// Direcciones de contratos
export const CONTRACTS = {
    CREDENTIALS: process.env.NEXT_PUBLIC_CREDENTIALS_CONTRACT as `0x${string}`,
    ISSUER_REGISTRY: process.env.NEXT_PUBLIC_ISSUER_REGISTRY_CONTRACT as `0x${string}`,
} as const;

// Verificar que las variables de entorno estén configuradas
export const isWeb3Configured = () => {
    return !!(
        process.env.NEXT_PUBLIC_CHAIN_ID &&
        process.env.NEXT_PUBLIC_RPC_URL &&
        process.env.NEXT_PUBLIC_RPC_URL !== ''
    );
};

export const areContractsConfigured = () => {
    return !!(
        CONTRACTS.CREDENTIALS &&
        CONTRACTS.ISSUER_REGISTRY &&
        CONTRACTS.ISSUER_REGISTRY
    );
};