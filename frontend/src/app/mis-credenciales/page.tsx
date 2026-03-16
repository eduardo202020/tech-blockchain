'use client';

import Link from "next/link";
import { useEffect, useState } from "react";
import { SectionHeader } from "@/components/ui/section-header";
import { CredentialService } from "@/services/credential-service";
import { Credential } from "@/types/credentials";
import { useAccount } from "wagmi";

export default function MisCredencialesPage() {
    const { address, isConnected } = useAccount();
    const [credentials, setCredentials] = useState<Credential[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isConnected && address) {
            loadMyCredentials(address);
            return;
        }
        setCredentials([]);
        setLoading(false);
    }, [isConnected, address]);

    const loadMyCredentials = async (userAddress?: string) => {
        setLoading(true);
        setError(null);

        try {
            const myCredentials = await CredentialService.getMyCredentials(userAddress);
            setCredentials(myCredentials);
        } catch (err) {
            console.error('Error loading credentials:', err);
            setError('Error al cargar credenciales');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <SectionHeader
                    title="Mis credenciales"
                    description="Cargando tus credenciales digitales..."
                />
                <div className="text-center py-12 text-zinc-400">
                    <div className="animate-pulse">Cargando credenciales...</div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="space-y-6">
                <SectionHeader
                    title="Mis credenciales"
                    description="Error al cargar credenciales"
                />
                <div className="text-center py-12">
                    <div className="text-red-400 mb-4">{error}</div>
                    <button
                        onClick={() => loadMyCredentials(address)}
                        className="text-sky-300 hover:text-sky-200 underline"
                    >
                        Reintentar
                    </button>
                </div>
            </div>
        );
    }

    if (!isConnected || !address) {
        return (
            <div className="space-y-6">
                <SectionHeader
                    title="Mis credenciales"
                    description="Conecta tu wallet para consultar tus credenciales emitidas en blockchain."
                />
                <div className="text-center py-12 text-amber-300">
                    Wallet no conectada.
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <SectionHeader
                title="Mis credenciales"
                description={`Tienes ${credentials.length} credencial(es) digital(es) emitida(s). Sistema funcional conectado.`}
            />

            <div className="rounded-xl border border-zinc-700/40 bg-zinc-900/50 px-4 py-3 text-sm text-zinc-300 flex flex-wrap items-center justify-between gap-3">
                <span>
                    Si aun no tienes wallet registrada en tu perfil, actualizala para que el admin pueda emitirte credenciales.
                </span>
                <Link
                    href="/mis-credenciales/perfil"
                    className="rounded-md border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-sky-200 hover:bg-sky-500/20 transition"
                >
                    Configurar mi wallet
                </Link>
            </div>

            {credentials.length === 0 ? (
                <div className="text-center py-12">
                    <div className="text-zinc-400 mb-4">
                        No tienes credenciales emitidas aún
                    </div>
                    <Link
                        href="/admin/credenciales"
                        className="text-sky-300 hover:text-sky-200 underline"
                    >
                        Ir al panel de administración
                    </Link>
                </div>
            ) : (
                <div className="rounded-2xl border border-zinc-700/40 bg-zinc-900/60 shadow-xl backdrop-blur-md p-0 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-left text-sm text-zinc-200">
                            <thead>
                                <tr className="border-b border-zinc-700/40 bg-zinc-800/60">
                                    <th className="px-4 py-3 font-semibold">Credential ID</th>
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
                                            <td className="px-4 py-3">
                                                {CredentialService.getCredentialTypeDisplayName(credential.type)}
                                            </td>
                                            <td className="px-4 py-3">{credential.title}</td>
                                            <td className="px-4 py-3">{displayData.issuedAtFormatted}</td>
                                            <td className="px-4 py-3">
                                                <EstadoBadge estado={displayData.status} />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

function EstadoBadge({ estado }: { estado: string }) {
    const classNameByEstado: Record<string, string> = {
        'Válida': "border-emerald-400/60 bg-emerald-400/10 text-emerald-200",
        'Revocada': "border-red-400/60 bg-red-400/10 text-red-200",
        'Expirada': "border-amber-400/60 bg-amber-400/10 text-amber-200",
    };
    return (
        <span
            className={`rounded-md border px-2 py-1 text-xs font-semibold backdrop-blur-sm ${classNameByEstado[estado] ?? "border-zinc-500/30 bg-zinc-700/30 text-zinc-200"}`}
        >
            {estado}
        </span>
    );
}