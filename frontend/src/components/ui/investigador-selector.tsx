'use client';

import React, { useState, useEffect } from 'react';
import { SelectField } from './select-field';
import { TextInput } from './text-input';
import { useInvestigadores } from '@/hooks/useInvestigadores';

interface InvestigadorSelectorProps {
    onInvestigadorSelected: (wallet: string, name: string) => void;
    selectedWallet?: string;
}

export function InvestigadorSelector({
    onInvestigadorSelected,
    selectedWallet
}: InvestigadorSelectorProps) {
    const { investigadores, loading, getInvestigadorOptions } = useInvestigadores();
    const [selectedOption, setSelectedOption] = useState<string>('');
    const [manualWallet, setManualWallet] = useState<string>('');
    const [useManualInput, setUseManualInput] = useState(false);

    // Inicializar con wallet seleccionada si existe
    useEffect(() => {
        if (selectedWallet) {
            const investigador = investigadores.find(inv => inv.wallet_address === selectedWallet);
            if (investigador) {
                setSelectedOption(investigador.id);
            } else {
                setManualWallet(selectedWallet);
                setUseManualInput(true);
            }
        }
    }, [selectedWallet, investigadores]);

    const handleInvestigadorSelect = (value: string) => {
        setSelectedOption(value);
        if (value) {
            const investigador = investigadores.find(inv => inv.id === value);
            if (investigador) {
                onInvestigadorSelected(investigador.wallet_address || '', investigador.full_name);
            }
        } else {
            onInvestigadorSelected('', '');
        }
    };

    const handleManualWalletChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setManualWallet(e.target.value);
        onInvestigadorSelected(e.target.value, 'Manual');
    };

    const toggleInputMode = () => {
        setUseManualInput(!useManualInput);
        setSelectedOption('');
        setManualWallet('');
        onInvestigadorSelected('', '');
    };

    if (loading) {
        return (
            <div className="text-zinc-400 text-sm">
                Cargando investigadores...
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <div className="text-sm text-zinc-300">
                    {useManualInput ? 'Ingreso manual de wallet' : 'Seleccionar investigador'}
                </div>
                <button
                    type="button"
                    onClick={toggleInputMode}
                    className="text-xs text-sky-400 hover:text-sky-300 underline"
                >
                    {useManualInput ? 'Seleccionar de lista' : 'Ingresar manualmente'}
                </button>
            </div>

            {useManualInput ? (
                <TextInput
                    placeholder="0x..."
                    value={manualWallet}
                    onChange={handleManualWalletChange}
                />
            ) : (
                <SelectField
                    options={[
                        { value: '', label: 'Seleccionar investigador...' },
                        ...getInvestigadorOptions()
                    ]}
                    value={selectedOption}
                    onChange={handleInvestigadorSelect}
                />
            )}

            {!useManualInput && selectedOption && (
                <div className="text-xs text-zinc-400 p-2 bg-zinc-800/30 rounded">
                    Wallet: <span className="font-mono">{investigadores.find(inv => inv.id === selectedOption)?.wallet_address || 'No registrada'}</span>
                </div>
            )}
        </div>
    );
}