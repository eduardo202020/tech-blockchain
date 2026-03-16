'use client';

import { useAccount, useChainId, useConnect, useDisconnect, useSwitchChain } from 'wagmi';
import { metaMask } from 'wagmi/connectors';
import { useState, useEffect } from 'react';
import { techlabTestnet } from '@/config/blockchain';

export function WalletButton() {
    const { address, isConnected } = useAccount();
    const chainId = useChainId();
    const { connect } = useConnect();
    const { disconnect } = useDisconnect();
    const { switchChain, isPending: isSwitching } = useSwitchChain();
    const [mounted, setMounted] = useState(false);

    const isWrongNetwork = isConnected && chainId !== techlabTestnet.id;

    // Prevent hydration mismatch
    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) {
        return (
            <button
                disabled
                className="px-4 py-2 bg-blue-600/50 text-zinc-300 rounded-lg text-sm font-medium cursor-not-allowed"
            >
                Cargando...
            </button>
        );
    }

    if (isConnected && address) {
        return (
            <div className="flex items-center gap-3">
                {isWrongNetwork && (
                    <button
                        onClick={() => switchChain({ chainId: techlabTestnet.id })}
                        disabled={isSwitching}
                        className="px-3 py-1.5 bg-amber-600/80 hover:bg-amber-600 text-white rounded-lg text-xs font-medium transition disabled:opacity-70"
                    >
                        {isSwitching ? 'Cambiando red...' : 'Cambiar a TechLab'}
                    </button>
                )}
                <div className="px-3 py-1.5 bg-green-600/20 border border-green-500/30 rounded-lg">
                    <span className="text-green-300 text-xs font-mono">
                        {`${address.slice(0, 6)}...${address.slice(-4)}`}
                    </span>
                </div>
                <button
                    onClick={() => disconnect()}
                    className="px-4 py-2 bg-red-600/80 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition"
                >
                    Desconectar
                </button>
            </div>
        );
    }

    return (
        <button
            onClick={() => connect({ connector: metaMask() })}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition"
        >
            Conectar Wallet
        </button>
    );
}