// Configuración de Wagmi para Web3
'use client';

import { http, createConfig } from 'wagmi';
import { metaMask, walletConnect, injected } from 'wagmi/connectors';
import { techlabTestnet, isWeb3Configured } from './blockchain';

// Configuración de conectores de wallet
const connectors = [
    injected({ target: 'metaMask' }),
    metaMask({
        dappMetadata: {
            name: 'Credenciales UNI',
            url: 'http://localhost:3001',
        }
    }),
    // Agregar WalletConnect si necesitas más wallets
    // walletConnect({ 
    //   projectId: 'YOUR_WALLET_CONNECT_PROJECT_ID' 
    // }),
];

// Configuración de Wagmi
export const config = createConfig({
    chains: [techlabTestnet],
    connectors,
    transports: {
        [techlabTestnet.id]: http(techlabTestnet.rpcUrls.default.http[0]),
    },
    ssr: true, // Para Next.js
});

// Hook para verificar si Web3 está disponible
export const useWeb3Status = () => {
    const configured = isWeb3Configured();

    return {
        isConfigured: configured,
        chainId: techlabTestnet.id,
        networkName: techlabTestnet.name,
        rpcUrl: techlabTestnet.rpcUrls.default.http[0],
    };
};

declare module 'wagmi' {
    interface Register {
        config: typeof config;
    }
}