'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useAccount } from 'wagmi';
import { getAddress, isAddress } from 'viem';
import { SectionHeader } from '@/components/ui/section-header';
import { FormField } from '@/components/ui/form-field';
import { SelectField } from '@/components/ui/select-field';
import { ActionButton } from '@/components/ui/action-button';
import { apiService, ApiInvestigador } from '@/services/api-service';

export default function PerfilWalletPage() {
    const { address, isConnected } = useAccount();

    const [investigadores, setInvestigadores] = useState<ApiInvestigador[]>([]);
    const [selectedInvestigadorId, setSelectedInvestigadorId] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState<'success' | 'error'>('success');

    const selectedInvestigador = useMemo(
        () => investigadores.find((inv) => inv.id === selectedInvestigadorId),
        [investigadores, selectedInvestigadorId]
    );

    useEffect(() => {
        const loadInvestigadores = async () => {
            setLoading(true);
            try {
                const data = await apiService.getAllInvestigadores();
                setInvestigadores(data);
            } catch (error) {
                console.error('Error loading investigadores:', error);
                showMessage('No se pudieron cargar los investigadores', 'error');
            } finally {
                setLoading(false);
            }
        };

        loadInvestigadores();
    }, []);

    const showMessage = (text: string, type: 'success' | 'error') => {
        setMessage(text);
        setMessageType(type);
        setTimeout(() => setMessage(''), 4500);
    };

    const handleSaveWallet = async () => {
        if (!isConnected || !address) {
            showMessage('Conecta tu wallet antes de guardar', 'error');
            return;
        }

        if (!selectedInvestigadorId) {
            showMessage('Selecciona tu usuario de investigador', 'error');
            return;
        }

        const normalizedAddress = address.toLowerCase();
        if (!isAddress(normalizedAddress)) {
            showMessage('La wallet conectada no es valida', 'error');
            return;
        }

        setSaving(true);
        try {
            const saved = await apiService.updateInvestigadorWallet(
                selectedInvestigadorId,
                getAddress(normalizedAddress)
            );

            setInvestigadores((prev) => prev.map((inv) => (
                inv.id === saved.id ? saved : inv
            )));

            showMessage('Wallet registrada correctamente para tu perfil', 'success');
        } catch (error: unknown) {
            const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
            showMessage(detail || 'No se pudo guardar la wallet', 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <SectionHeader
                    title="Mi perfil blockchain"
                    description="Cargando informacion de investigadores..."
                />
                <div className="text-zinc-400">Cargando...</div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <SectionHeader
                title="Mi perfil blockchain"
                description="Selecciona tu usuario y guarda la wallet conectada para que el admin pueda emitirte credenciales."
            />

            {message && (
                <div className={`rounded-lg border px-3 py-2 text-sm ${messageType === 'success'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-red-500/40 bg-red-500/10 text-red-200'
                    }`}>
                    {message}
                </div>
            )}

            <div className="rounded-xl border border-zinc-700/40 bg-zinc-900/60 p-4 space-y-4">
                <FormField label="Usuario investigador">
                    <SelectField
                        value={selectedInvestigadorId}
                        onChange={setSelectedInvestigadorId}
                        options={[
                            { value: '', label: 'Selecciona tu usuario...' },
                            ...investigadores
                                .filter((inv) => inv.role === 'researcher' || inv.role === 'admin')
                                .map((inv) => ({
                                    value: inv.id,
                                    label: `${inv.full_name} (@${inv.username})`,
                                })),
                        ]}
                    />
                </FormField>

                <div className="text-sm text-zinc-300">
                    Wallet conectada:{' '}
                    <span className="font-mono text-sky-300">
                        {isConnected && address ? getAddress(address.toLowerCase()) : 'No conectada'}
                    </span>
                </div>

                {selectedInvestigador && (
                    <div className="text-sm text-zinc-300">
                        Wallet registrada actualmente:{' '}
                        <span className="font-mono text-zinc-200">
                            {selectedInvestigador.wallet_address || 'No registrada'}
                        </span>
                    </div>
                )}

                <div className="flex flex-wrap gap-3">
                    <ActionButton
                        label={saving ? 'Guardando...' : 'Guardar wallet conectada'}
                        onClick={handleSaveWallet}
                        disabled={saving || !isConnected || !address || !selectedInvestigadorId}
                    />
                    <Link href="/mis-credenciales" className="rounded-md border border-zinc-600/50 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-800/60 transition">
                        Volver a Mis credenciales
                    </Link>
                </div>
            </div>

            <div className="text-xs text-zinc-400">
                Consejo: inicia sesion con la wallet correcta antes de guardar. El admin emitira credenciales a esta direccion.
            </div>
        </div>
    );
}
