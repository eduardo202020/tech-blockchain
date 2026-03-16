'use client';

import { useAccount, useBalance, useChainId } from 'wagmi';
import { formatUnits } from 'viem';
import { useGetStats, useGetIssuer } from '@/hooks/useCredentialContract';

export function BlockchainStatus() {
    const { address, isConnected } = useAccount();
    const chainId = useChainId();
    const { data: balance } = useBalance({ address });
    const { data: stats, error: statsError } = useGetStats();
    const { data: issuerData, error: issuerError } = useGetIssuer(address);

    if (!isConnected) {
        return (
            <div className="bg-amber-900/20 border border-amber-600/30 rounded-lg p-4">
                <h3 className="text-amber-300 font-semibold mb-2">⚠️ Wallet no conectado</h3>
                <p className="text-amber-200/80 text-sm">
                    Conecta tu wallet para acceder a las funciones blockchain
                </p>
            </div>
        );
    }

    return (
        <div className="bg-gray-800/40 border border-gray-600/30 rounded-lg p-4 space-y-3">
            <h3 className="text-white font-semibold">🔗 Estado del Blockchain</h3>

            {/* Información de la wallet */}
            <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-gray-300">Dirección:</span>
                    <span className="text-blue-400 font-mono">
                        {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : 'N/A'}
                    </span>
                </div>

                <div className="flex justify-between">
                    <span className="text-gray-300">Red:</span>
                    <span className="text-green-400">{chainId}</span>
                </div>

                <div className="flex justify-between">
                    <span className="text-gray-300">Balance:</span>
                    <span className="text-green-400">
                        {balance ? `${parseFloat(formatUnits(balance.value, balance.decimals)).toFixed(4)} ${balance.symbol}` : 'Cargando...'}
                    </span>
                </div>
            </div>

            {/* Estado del contrato */}
            <div className="border-t border-gray-600/30 pt-3">
                <h4 className="text-gray-200 font-medium mb-2">📋 Estado del Contrato</h4>

                {statsError ? (
                    <div className="space-y-2">
                        <div className="text-red-400 text-sm">
                            ❌ Error: {statsError.message.includes('CONTRACT_NOT_DEPLOYED') || statsError.message.includes('call revert exception')
                                ? 'Contrato no desplegado'
                                : 'No se puede conectar al contrato'
                            }
                        </div>
                        <div className="text-yellow-300 text-xs bg-yellow-900/20 p-2 rounded border border-yellow-600/30">
                            <div className="font-semibold mb-1">🚀 Para usar funciones blockchain:</div>
                            <div>1. Despliega el contrato en Tenderly Virtual TestNet</div>
                            <div>2. Actualiza la dirección en src/config/contract.ts</div>
                            <div>3. Asegúrate de tener ETH de prueba en tu wallet</div>
                        </div>
                    </div>
                ) : stats ? (
                    <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-300">Total Credenciales:</span>
                            <span className="text-blue-400">{stats[0]?.toString() || '0'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-300">Total Emisores:</span>
                            <span className="text-blue-400">{stats[1]?.toString() || '0'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-300">Credenciales Activas:</span>
                            <span className="text-green-400">{stats[2]?.toString() || '0'}</span>
                        </div>
                    </div>
                ) : (
                    <div className="text-yellow-400 text-sm">🔄 Cargando estadísticas...</div>
                )}
            </div>

            {/* Estado del issuer */}
            <div className="border-t border-gray-600/30 pt-3">
                <h4 className="text-gray-200 font-medium mb-2">👤 Estado como Emisor</h4>

                {issuerError ? (
                    <div className="text-gray-400 text-sm">
                        ℹ️ No registrado como emisor
                    </div>
                ) : issuerData && issuerData[5] ? (
                    <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-300">Nombre:</span>
                            <span className="text-green-400">{issuerData[1]}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-300">Estado:</span>
                            <span className={issuerData[4] ? "text-green-400" : "text-red-400"}>
                                {issuerData[4] ? '✅ Autorizado' : '❌ No autorizado'}
                            </span>
                        </div>
                        <div className="text-gray-300 text-xs">
                            {issuerData[2]} - {issuerData[3]}
                        </div>
                    </div>
                ) : (
                    <div className="text-gray-400 text-sm">
                        ℹ️ No registrado como emisor
                    </div>
                )}
            </div>
        </div>
    );
}