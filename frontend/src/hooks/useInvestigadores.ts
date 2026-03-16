// Hook para cargar y gestionar investigadores
'use client';

import { useState, useEffect } from 'react';
import { getAddress, isAddress } from 'viem';

export interface Investigador {
    id: string;
    username: string;
    full_name: string;
    email: string;
    role: string;
    avatar_url: string;
    projects: string[];
    phone: string;
    linkedin_url: string;
    wallet_address: string;
    created_at: string;
    updated_at: string;
}

interface InvestigadoresData {
    usuarios: Investigador[];
}

const normalizeWalletAddress = (wallet?: string): string => {
    const rawWallet = (wallet || '').trim();
    if (!rawWallet) {
        return '';
    }

    // Accept non-checksummed input and persist checksummed canonical form.
    const lowerWallet = rawWallet.toLowerCase();
    if (!isAddress(lowerWallet)) {
        return '';
    }

    return getAddress(lowerWallet);
};

const normalizeInvestigadores = (investigadores: Investigador[]): Investigador[] => {
    return investigadores.map((inv) => ({
        ...inv,
        wallet_address: normalizeWalletAddress(inv.wallet_address),
    }));
};

export function useInvestigadores() {
    const [investigadores, setInvestigadores] = useState<Investigador[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadInvestigadores = async () => {
            try {
                const envApiBase = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
                const apiCandidates = [
                    envApiBase ? `${envApiBase}/investigadores` : '',
                    '/api/investigadores',
                    'http://localhost:8000/investigadores',
                ].filter(Boolean);

                let loaded = false;
                for (const url of apiCandidates) {
                    const response = await fetch(url);
                    if (!response.ok) {
                        continue;
                    }

                    const data: Investigador[] = await response.json();
                    setInvestigadores(normalizeInvestigadores(data));
                    loaded = true;
                    break;
                }

                if (!loaded) {
                    const compatCandidates = [
                        envApiBase ? `${envApiBase}/investigadores.json` : '',
                        '/api/investigadores.json',
                        'http://localhost:8000/investigadores.json',
                        '/investigadores.json',
                    ].filter(Boolean);

                    for (const url of compatCandidates) {
                        const response = await fetch(url);
                        if (!response.ok) {
                            continue;
                        }

                        const data: InvestigadoresData = await response.json();
                        setInvestigadores(normalizeInvestigadores(data.usuarios));
                        loaded = true;
                        break;
                    }
                }

                if (!loaded) {
                    throw new Error('Failed to load investigadores from all sources');
                }
            } catch (err) {
                console.error('Error loading investigadores:', err);
                setError('Error al cargar investigadores');
            } finally {
                setLoading(false);
            }
        };

        loadInvestigadores();
    }, []);

    const findInvestigadorByName = (name: string): Investigador | undefined => {
        return investigadores.find(inv =>
            inv.full_name.toLowerCase().includes(name.toLowerCase()) ||
            inv.username.toLowerCase().includes(name.toLowerCase())
        );
    };

    const getInvestigadorOptions = () => {
        return investigadores.map(inv => ({
            value: inv.id,
            label: `${inv.full_name} (@${inv.username})`,
            wallet: inv.wallet_address,
            investigador: inv
        }));
    };

    return {
        investigadores,
        loading,
        error,
        findInvestigadorByName,
        getInvestigadorOptions
    };
}