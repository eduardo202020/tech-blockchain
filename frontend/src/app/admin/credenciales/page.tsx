'use client';

import Link from "next/link";
import { useState, useEffect } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { FormField } from "@/components/ui/form-field";
import { InfoCard } from "@/components/ui/info-card";
import { SelectField } from "@/components/ui/select-field";
import { SectionHeader } from "@/components/ui/section-header";
import { TextInput } from "@/components/ui/text-input";
import { InvestigadorSelector } from "@/components/ui/investigador-selector";
import { CredentialService } from "@/services/credential-service";
import { apiService, ApiAdminAccess } from "@/services/api-service";
import { techlabTestnet } from "@/config/blockchain";
import { useAccount, useChainId, useSwitchChain } from "wagmi";
import { useIssueCredential, useRevokeCredential, useWaitForTransaction } from "@/hooks/useCredentialContract";
import { Credential, CredentialType } from "@/types/credentials";
import { getAddress, isAddress } from "viem";
import { useInvestigadores } from "@/hooks/useInvestigadores";

export default function AdminCredencialesPage() {
    const { address, isConnected } = useAccount();
    const chainId = useChainId();
    const { switchChain, isPending: isSwitchingNetwork } = useSwitchChain();
    const { issueCredential } = useIssueCredential();
    const { revokeCredential } = useRevokeCredential();
    const isWrongNetwork = isConnected && chainId !== techlabTestnet.id;

    const [credentials, setCredentials] = useState<Credential[]>([]);
    const [loading, setLoading] = useState(false);
    const [issueLoading, setIssueLoading] = useState(false);
    const [revokeLoading, setRevokeLoading] = useState(false);
    const [issueTxHash, setIssueTxHash] = useState<`0x${string}` | undefined>();
    const [revokeTxHash, setRevokeTxHash] = useState<`0x${string}` | undefined>();

    const issueReceipt = useWaitForTransaction(issueTxHash);
    const revokeReceipt = useWaitForTransaction(revokeTxHash);

    // Formulario de emisión
    const [issueForm, setIssueForm] = useState({
        subject: '',
        type: 'participacion' as CredentialType,
        title: '',
        description: '',
        documentUrl: ''
    });

    // Estado para el investigador seleccionado
    const [selectedInvestigador, setSelectedInvestigador] = useState({
        name: '',
        wallet: ''
    });

    // Formulario de revocación
    const [revokeCredentialId, setRevokeCredentialId] = useState('');

    // Estados de notificación
    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState<'success' | 'error'>('success');
    const [adminAccess, setAdminAccess] = useState<ApiAdminAccess | null>(null);
    const [checkingAdminAccess, setCheckingAdminAccess] = useState(false);
    const [walletTargetId, setWalletTargetId] = useState('');
    const [walletTargetValue, setWalletTargetValue] = useState('');
    const [walletUpdateLoading, setWalletUpdateLoading] = useState(false);
    const { investigadores } = useInvestigadores();

    useEffect(() => {
        loadCredentials();
    }, []);

    useEffect(() => {
        const validateAdminAccess = async () => {
            if (!isConnected || !address) {
                setAdminAccess(null);
                return;
            }

            setCheckingAdminAccess(true);
            try {
                const access = await apiService.getAdminAccess(address);
                setAdminAccess(access);
            } catch (error) {
                console.error('Error validating admin access:', error);
                setAdminAccess(null);
            } finally {
                setCheckingAdminAccess(false);
            }
        };

        validateAdminAccess();
    }, [isConnected, address]);

    useEffect(() => {
        if (issueReceipt.isSuccess && issueTxHash) {
            showMessage(`Credencial emitida en blockchain. Tx: ${issueTxHash.slice(0, 10)}...`, 'success');
            setIssueTxHash(undefined);
            loadCredentials();
        }
    }, [issueReceipt.isSuccess, issueTxHash]);

    useEffect(() => {
        if (issueReceipt.isError && issueTxHash) {
            showMessage('La transacción de emisión falló o fue rechazada', 'error');
            setIssueTxHash(undefined);
        }
    }, [issueReceipt.isError, issueTxHash]);

    useEffect(() => {
        if (revokeReceipt.isSuccess && revokeTxHash) {
            showMessage(`Credencial revocada en blockchain. Tx: ${revokeTxHash.slice(0, 10)}...`, 'success');
            setRevokeTxHash(undefined);
            loadCredentials();
        }
    }, [revokeReceipt.isSuccess, revokeTxHash]);

    useEffect(() => {
        if (revokeReceipt.isError && revokeTxHash) {
            showMessage('La transacción de revocación falló o fue rechazada', 'error');
            setRevokeTxHash(undefined);
        }
    }, [revokeReceipt.isError, revokeTxHash]);

    const loadCredentials = async () => {
        setLoading(true);
        try {
            const allCredentials = await CredentialService.getAllCredentials();
            setCredentials(allCredentials);
        } catch (error) {
            console.error('Error loading credentials:', error);
            showMessage('Error al cargar credenciales', 'error');
        } finally {
            setLoading(false);
        }
    };

    const showMessage = (text: string, type: 'success' | 'error') => {
        setMessage(text);
        setMessageType(type);
        setTimeout(() => setMessage(''), 4000);
    };

    const ensureTechLabNetwork = async (): Promise<boolean> => {
        if (typeof window === 'undefined' || !(window as any).ethereum) {
            showMessage('No se detectó MetaMask en el navegador', 'error');
            return false;
        }

        const ethereum = (window as any).ethereum;
        const expectedHexChainId = `0x${techlabTestnet.id.toString(16)}`;

        try {
            const currentHexChainId: string = await ethereum.request({ method: 'eth_chainId' });
            if (currentHexChainId.toLowerCase() === expectedHexChainId.toLowerCase()) {
                return true;
            }

            try {
                await ethereum.request({
                    method: 'wallet_switchEthereumChain',
                    params: [{ chainId: expectedHexChainId }],
                });
                return true;
            } catch (switchError: any) {
                if (switchError?.code === 4902) {
                    await ethereum.request({
                        method: 'wallet_addEthereumChain',
                        params: [{
                            chainId: expectedHexChainId,
                            chainName: techlabTestnet.name,
                            nativeCurrency: techlabTestnet.nativeCurrency,
                            rpcUrls: [techlabTestnet.rpcUrls.default.http[0]],
                            blockExplorerUrls: [techlabTestnet.blockExplorers?.default?.url || 'https://dashboard.tenderly.co/explorer'],
                        }],
                    });
                    return true;
                }
                throw switchError;
            }
        } catch {
            showMessage('No se pudo cambiar a TechLab TestNet. Cámbiala manualmente en MetaMask.', 'error');
            return false;
        }
    };

    const handleInvestigadorSelected = (wallet: string, name: string) => {
        setSelectedInvestigador({ wallet, name });
        setIssueForm({ ...issueForm, subject: wallet });
    };

    const handleWalletTargetSelected = (value: string) => {
        setWalletTargetId(value);
        const found = investigadores.find((inv) => inv.id === value);
        setWalletTargetValue(found?.wallet_address || '');
    };

    const handleAdminUpdateWallet = async () => {
        if (!adminAccess?.can_access_admin) {
            showMessage('Solo administradores autorizados pueden actualizar wallets', 'error');
            return;
        }

        if (!walletTargetId) {
            showMessage('Selecciona un usuario para actualizar wallet', 'error');
            return;
        }

        const rawWallet = walletTargetValue.trim();
        const lowerWallet = rawWallet.toLowerCase();
        if (!isAddress(lowerWallet)) {
            showMessage('La wallet ingresada no es válida', 'error');
            return;
        }

        setWalletUpdateLoading(true);
        try {
            const checksumWallet = getAddress(lowerWallet);
            const updated = await apiService.updateInvestigadorWallet(walletTargetId, checksumWallet);
            setWalletTargetValue(updated.wallet_address || checksumWallet);
            showMessage(`Wallet actualizada para ${updated.full_name}`, 'success');
        } catch (error: unknown) {
            const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
            showMessage(detail || 'No se pudo actualizar la wallet', 'error');
        } finally {
            setWalletUpdateLoading(false);
        }
    };

    const handleIssueCredential = async () => {
        if (!isConnected || !address) {
            showMessage('Conecta tu wallet para emitir credenciales', 'error');
            return;
        }

        if (!adminAccess?.can_access_admin) {
            showMessage('Acceso denegado: solo admins autorizados como emisor pueden emitir.', 'error');
            return;
        }

        const networkReady = await ensureTechLabNetwork();
        if (!networkReady) {
            return;
        }

        if (!selectedInvestigador.wallet || !issueForm.title) {
            showMessage('Por favor seleccione un investigador y complete el título', 'error');
            return;
        }

        const recipientRaw = selectedInvestigador.wallet.trim();
        const recipientLower = recipientRaw.toLowerCase();

        if (!isAddress(recipientLower)) {
            showMessage('El wallet del investigador no es válido. Corrígelo o ingrésalo manualmente.', 'error');
            return;
        }

        const recipientAddress = getAddress(recipientLower);

        setIssueLoading(true);
        try {
            const hashSeed = `${recipientAddress}-${issueForm.type}-${issueForm.title}-${Date.now()}`;
            let hashAccumulator = 0;
            for (let index = 0; index < hashSeed.length; index++) {
                hashAccumulator = ((hashAccumulator << 5) - hashAccumulator) + hashSeed.charCodeAt(index);
                hashAccumulator |= 0;
            }

            const txHash = await issueCredential({
                recipient: recipientAddress,
                credentialType: issueForm.type,
                title: issueForm.title,
                description: issueForm.description || '',
                pdfUrl: issueForm.documentUrl || '',
                credentialHash: Math.abs(hashAccumulator).toString(16),
                expiresAt: new Date(Date.now() + (365 * 24 * 60 * 60 * 1000)),
            });
            setIssueTxHash(txHash);
            showMessage(`Transacción enviada para ${selectedInvestigador.name}. Esperando confirmación...`, 'success');

            // Limpiar formulario
            setIssueForm({
                subject: '',
                type: 'participacion',
                title: '',
                description: '',
                documentUrl: ''
            });
            setSelectedInvestigador({ name: '', wallet: '' });

        } catch (error) {
            const rawError = error instanceof Error ? error.message : 'Error desconocido';
            const errorMessage = rawError.includes('does not match the target chain')
                ? 'Red incorrecta: cambia MetaMask a TechLab TestNet e intenta de nuevo.'
                : rawError.includes('No estas autorizado como emisor')
                    ? 'Tu wallet no está autorizada como emisor en el contrato.'
                    : rawError.includes('insufficient funds')
                        ? 'Saldo insuficiente de ETH para pagar gas en TechLab TestNet.'
                        : rawError;
            showMessage(`Error al emitir credencial: ${errorMessage}`, 'error');
        } finally {
            setIssueLoading(false);
        }
    };

    const handleRevokeCredential = async () => {
        if (!isConnected || !address) {
            showMessage('Conecta tu wallet para revocar credenciales', 'error');
            return;
        }

        if (!adminAccess?.can_access_admin) {
            showMessage('Acceso denegado: solo admins autorizados como emisor pueden revocar.', 'error');
            return;
        }

        const networkReady = await ensureTechLabNetwork();
        if (!networkReady) {
            return;
        }

        if (!revokeCredentialId.trim()) {
            showMessage('Por favor ingrese un ID de credencial válido', 'error');
            return;
        }

        const parsedCredentialId = Number(revokeCredentialId.trim());
        if (!Number.isFinite(parsedCredentialId) || parsedCredentialId <= 0) {
            showMessage('El ID debe ser numérico (ejemplo: 1)', 'error');
            return;
        }

        setRevokeLoading(true);
        try {
            const txHash = await revokeCredential(parsedCredentialId, 'Revocada por administrador');
            setRevokeTxHash(txHash);
            showMessage(`Transacción de revocación enviada para ID ${revokeCredentialId}. Esperando confirmación...`, 'success');
            setRevokeCredentialId('');

        } catch (error) {
            const rawError = error instanceof Error ? error.message : 'Error desconocido';
            const errorMessage = rawError.includes('does not match the target chain')
                ? 'Red incorrecta: cambia MetaMask a TechLab TestNet e intenta de nuevo.'
                : rawError.includes('No estas autorizado como emisor')
                    ? 'Tu wallet no está autorizada como emisor en el contrato.'
                    : rawError.includes('insufficient funds')
                        ? 'Saldo insuficiente de ETH para pagar gas en TechLab TestNet.'
                        : rawError;
            showMessage(`Error al revocar credencial: ${errorMessage}`, 'error');
        } finally {
            setRevokeLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <SectionHeader
                title="Panel administrativo de credenciales"
                description="Emite o revoca credenciales on-chain con la wallet conectada."
            />

            {!isConnected && (
                <div className="rounded-lg p-4 bg-amber-900/30 border border-amber-600/30 text-amber-200">
                    Conecta tu wallet para emitir y revocar credenciales en blockchain.
                </div>
            )}

            {isWrongNetwork && (
                <div className="rounded-lg p-4 bg-amber-900/30 border border-amber-600/30 text-amber-200 flex items-center justify-between gap-3">
                    <span>Red incorrecta. Cambia a <strong>{techlabTestnet.name}</strong> (chainId: {techlabTestnet.id}).</span>
                    <button
                        onClick={() => switchChain({ chainId: techlabTestnet.id })}
                        disabled={isSwitchingNetwork}
                        className="px-3 py-2 rounded-lg bg-amber-500 text-black font-semibold text-sm disabled:opacity-60"
                    >
                        {isSwitchingNetwork ? 'Cambiando...' : 'Cambiar red'}
                    </button>
                </div>
            )}

            {checkingAdminAccess && isConnected && (
                <div className="rounded-lg p-4 bg-blue-900/30 border border-blue-600/30 text-blue-200">
                    Verificando permisos de administrador...
                </div>
            )}

            {!checkingAdminAccess && isConnected && (!adminAccess || !adminAccess.can_access_admin) && (
                <div className="rounded-lg p-4 bg-red-900/30 border border-red-600/30 text-red-200 space-y-1">
                    <div className="font-semibold">Acceso restringido al panel admin</div>
                    <div className="text-sm">
                        Esta wallet debe cumplir ambos requisitos: rol <strong>admin</strong> en la base de datos y autorización de emisor en el contrato.
                    </div>
                    {adminAccess && (
                        <div className="text-sm">
                            Estado actual: rol admin = <strong>{adminAccess.is_admin_role ? 'si' : 'no'}</strong>, emisor autorizado = <strong>{adminAccess.is_authorized_issuer ? 'si' : 'no'}</strong>.
                        </div>
                    )}
                </div>
            )}

            {/* Mensaje de notificación */}
            {message && (
                <div className={`rounded-lg p-4 ${messageType === 'success'
                    ? 'bg-emerald-900/30 border border-emerald-600/30 text-emerald-200'
                    : 'bg-red-900/30 border border-red-600/30 text-red-200'
                    }`}>
                    {message}
                </div>
            )}

            {adminAccess?.can_access_admin && (
                <>
                    <InfoCard title="Administrar wallets de usuarios">
                        <div className="space-y-3">
                            <FormField label="Usuario a actualizar">
                                <SelectField
                                    value={walletTargetId}
                                    onChange={handleWalletTargetSelected}
                                    options={[
                                        { value: '', label: 'Selecciona usuario...' },
                                        ...investigadores.map((inv) => ({
                                            value: inv.id,
                                            label: `${inv.full_name} (@${inv.username}) - ${inv.role}`,
                                        })),
                                    ]}
                                />
                            </FormField>
                            <FormField label="Wallet destino">
                                <TextInput
                                    placeholder="0x..."
                                    value={walletTargetValue}
                                    onChange={(e) => setWalletTargetValue(e.target.value)}
                                />
                            </FormField>
                            <div className="text-xs text-zinc-400">
                                Usa esta sección para registrar la wallet de admins como Luis cuando aún no la hayan guardado en su perfil.
                            </div>
                            <ActionButton
                                label={walletUpdateLoading ? 'Actualizando...' : 'Actualizar wallet del usuario'}
                                onClick={handleAdminUpdateWallet}
                                disabled={walletUpdateLoading || !walletTargetId || !walletTargetValue.trim()}
                            />
                        </div>
                    </InfoCard>

                    <section className="grid gap-4 md:grid-cols-2">
                        <InfoCard title="Emitir credencial">
                            <div className="space-y-3">
                                <FormField label="Seleccionar investigador *">
                                    <InvestigadorSelector
                                        onInvestigadorSelected={handleInvestigadorSelected}
                                        selectedWallet={selectedInvestigador.wallet}
                                    />
                                </FormField>
                                {selectedInvestigador.name && (
                                    <div className="text-sm text-emerald-300 bg-emerald-900/20 p-2 rounded">
                                        ✅ Investigador seleccionado: <strong>{selectedInvestigador.name}</strong>
                                    </div>
                                )}
                                <FormField label="Tipo de credencial *">
                                    <SelectField
                                        options={[
                                            { value: 'participacion', label: 'Participación' },
                                            { value: 'rol', label: 'Rol' },
                                            { value: 'capacitacion', label: 'Capacitación' },
                                            { value: 'certificacion', label: 'Certificación' }
                                        ]}
                                        value={issueForm.type}
                                        onChange={(value) => setIssueForm({ ...issueForm, type: value as CredentialType })}
                                    />
                                </FormField>
                                <FormField label="Título de la credencial *">
                                    <TextInput
                                        placeholder="Ej: Investigador activo en Blockchain – 2026"
                                        value={issueForm.title}
                                        onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })}
                                    />
                                </FormField>
                                <FormField label="Descripción (opcional)">
                                    <TextInput
                                        placeholder="Descripción adicional..."
                                        value={issueForm.description}
                                        onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
                                    />
                                </FormField>
                                <FormField label="Link de constancia (PDF)">
                                    <TextInput
                                        placeholder="https://ejemplo.com/constancia.pdf"
                                        value={issueForm.documentUrl}
                                        onChange={(e) => setIssueForm({ ...issueForm, documentUrl: e.target.value })}
                                    />
                                </FormField>
                                <ActionButton
                                    label={issueLoading || issueReceipt.isLoading ? "Enviando transacción..." : "Emitir credencial"}
                                    onClick={handleIssueCredential}
                                    disabled={issueLoading || issueReceipt.isLoading || !isConnected || isWrongNetwork || checkingAdminAccess || !adminAccess?.can_access_admin}
                                />
                            </div>
                        </InfoCard>

                        <InfoCard title="Revocar credencial">
                            <div className="space-y-3">
                                <FormField label="ID de credencial">
                                    <TextInput
                                        placeholder="Ej: 1"
                                        value={revokeCredentialId}
                                        onChange={(e) => setRevokeCredentialId(e.target.value)}
                                    />
                                </FormField>
                                <ActionButton
                                    label={revokeLoading || revokeReceipt.isLoading ? "Enviando transacción..." : "Revocar credencial"}
                                    onClick={handleRevokeCredential}
                                    disabled={revokeLoading || revokeReceipt.isLoading || !isConnected || isWrongNetwork || checkingAdminAccess || !adminAccess?.can_access_admin}
                                />
                            </div>
                        </InfoCard>
                    </section>

                    <InfoCard title="Historial de credenciales">
                        {loading ? (
                            <div className="text-center py-8 text-zinc-400">
                                Cargando credenciales...
                            </div>
                        ) : credentials.length === 0 ? (
                            <div className="text-center py-8 text-zinc-400">
                                No hay credenciales emitidas aún
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-left text-sm text-zinc-200">
                                    <thead>
                                        <tr className="border-b border-zinc-700/40 bg-zinc-800/60">
                                            <th className="px-4 py-3 font-semibold">Credential ID</th>
                                            <th className="px-4 py-3 font-semibold">Subject</th>
                                            <th className="px-4 py-3 font-semibold">Tipo</th>
                                            <th className="px-4 py-3 font-semibold">Título</th>
                                            <th className="px-4 py-3 font-semibold">Fecha</th>
                                            <th className="px-4 py-3 font-semibold">Estado</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {credentials.map((credential) => {
                                            const displayData = CredentialService.formatCredentialForDisplay(credential);
                                            return (
                                                <tr
                                                    key={credential.credentialId}
                                                    className="border-b border-zinc-700/30 last:border-b-0 hover:bg-zinc-800/40 transition-colors"
                                                >
                                                    <td className="px-4 py-3">
                                                        <Link
                                                            href={`/credenciales/${credential.credentialId}`}
                                                            className="text-sky-300 hover:text-sky-200 underline underline-offset-2 font-mono"
                                                        >
                                                            {credential.credentialId}
                                                        </Link>
                                                    </td>
                                                    <td className="px-4 py-3 font-mono text-xs">{displayData.subjectShort}</td>
                                                    <td className="px-4 py-3">
                                                        {CredentialService.getCredentialTypeDisplayName(credential.type)}
                                                    </td>
                                                    <td className="px-4 py-3 truncate max-w-xs" title={credential.title}>
                                                        {credential.title}
                                                    </td>
                                                    <td className="px-4 py-3">{displayData.issuedAtFormatted}</td>
                                                    <td className="px-4 py-3">
                                                        <EstadoAdminBadge estado={displayData.status} />
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </InfoCard>
                </>
            )}
        </div>
    );
}

function EstadoAdminBadge({ estado }: { estado: string }) {
    const classNameByEstado: Record<string, string> = {
        'Válida': "border-emerald-400/60 bg-emerald-400/10 text-emerald-200",
        'Revocada': "border-red-400/60 bg-red-400/10 text-red-200",
        'Expirada': "border-amber-400/60 bg-amber-400/10 text-amber-200",
        'Pendiente': "border-blue-400/60 bg-blue-400/10 text-blue-200",
    };
    return (
        <span
            className={`rounded-md border px-2 py-1 text-xs font-semibold backdrop-blur-sm ${classNameByEstado[estado] ?? "border-zinc-500/30 bg-zinc-700/30 text-zinc-200"}`}
        >
            {estado}
        </span>
    );
}