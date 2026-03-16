'use client';

import Link from "next/link";
import { useEffect, useState } from "react";
import { InfoCard } from "@/components/ui/info-card";
import { PlaceholderPanel } from "@/components/ui/placeholder-panel";
import { SectionHeader } from "@/components/ui/section-header";
import { CredentialService } from "@/services/credential-service";
import { Credential, CredentialVerificationResult } from "@/types/credentials";

type CredentialDetailPageProps = {
    params: Promise<{ id: string }>;
};

export default function CredentialDetailPage({ params }: CredentialDetailPageProps) {
    const [id, setId] = useState<string>('');
    const [credential, setCredential] = useState<Credential | null>(null);
    const [verification, setVerification] = useState<CredentialVerificationResult | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadParams = async () => {
            const resolvedParams = await params;
            setId(resolvedParams.id);
            loadCredential(resolvedParams.id);
        };
        loadParams();
    }, [params]);

    const loadCredential = async (credentialId: string) => {
        setLoading(true);
        setError(null);

        try {
            // Cargar credencial y verificación en paralelo
            const [credentialData, verificationData] = await Promise.all([
                CredentialService.getCredential(credentialId),
                CredentialService.verifyCredential(credentialId)
            ]);

            setCredential(credentialData);
            setVerification(verificationData);

            if (!credentialData) {
                setError('Credencial no encontrada');
            }
        } catch (err) {
            console.error('Error loading credential:', err);
            setError('Error al cargar la credencial');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <SectionHeader
                    title={`Detalle de credencial: ${id}`}
                    description="Cargando información de la credencial..."
                />
                <div className="text-center py-12 text-zinc-400">
                    <div className="animate-pulse">Cargando credencial...</div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="space-y-6">
                <SectionHeader
                    title={`Detalle de credencial: ${id}`}
                    description="Error al cargar credencial"
                />
                <div className="text-center py-12">
                    <div className="text-red-400 mb-4">{error}</div>
                    <Link
                        href="/mis-credenciales"
                        className="text-sky-300 hover:text-sky-200 underline"
                    >
                        Volver a Mis credenciales
                    </Link>
                </div>
            </div>
        );
    }

    if (!credential || !verification) {
        return (
            <div className="space-y-6">
                <SectionHeader
                    title={`Detalle de credencial: ${id}`}
                    description="Credencial no encontrada"
                />
                <div className="text-center py-12 text-zinc-400">
                    Credencial no encontrada
                </div>
            </div>
        );
    }

    const displayData = CredentialService.formatCredentialForDisplay(credential);

    return (
        <div className="space-y-6">
            <SectionHeader
                title={`Detalle de credencial: ${id}`}
                description="Información completa y estado de verificación de la credencial digital."
            />

            <div className="flex flex-wrap gap-4 text-sm">
                <Link
                    href="/mis-credenciales"
                    className="text-sky-300 hover:text-sky-200 underline underline-offset-2"
                >
                    ← Volver a Mis credenciales
                </Link>
                <Link
                    href="/admin/credenciales"
                    className="text-sky-300 hover:text-sky-200 underline underline-offset-2"
                >
                    ← Volver a Admin
                </Link>
                <Link
                    href="/verificar"
                    className="text-sky-300 hover:text-sky-200 underline underline-offset-2"
                >
                    Verificar otra credencial →
                </Link>
            </div>

            {/* Estado general */}
            <div className={`p-4 rounded-lg border ${verification.valid
                    ? 'bg-emerald-900/20 border-emerald-600/30 text-emerald-200'
                    : 'bg-red-900/20 border-red-600/30 text-red-200'
                }`}>
                <div className="font-semibold">
                    {verification.valid ? '✅ Credencial válida y verificada' : '❌ Credencial no válida o con problemas'}
                </div>
                <div className="text-sm mt-1 opacity-80">
                    Verificado el: {verification.verifiedAt.toLocaleString('es-ES')}
                </div>
            </div>

            <section className="grid gap-4 md:grid-cols-2">
                <InfoCard title="Información general">
                    <ul className="space-y-2">
                        <li className="text-zinc-200">
                            <strong>Credential ID:</strong>
                            <span className="font-mono text-sky-300 ml-2">{credential.credentialId}</span>
                        </li>
                        <li className="text-zinc-200">
                            <strong>Tipo:</strong>
                            <span className="text-zinc-100 ml-2">
                                {CredentialService.getCredentialTypeDisplayName(credential.type)}
                            </span>
                        </li>
                        <li className="text-zinc-200">
                            <strong>Título:</strong>
                            <div className="text-zinc-100 mt-1">{credential.title}</div>
                        </li>
                        {credential.description && (
                            <li className="text-zinc-200">
                                <strong>Descripción:</strong>
                                <div className="text-zinc-100 mt-1">{credential.description}</div>
                            </li>
                        )}
                        <li className="text-zinc-200">
                            <strong>Beneficiario:</strong>
                            <span className="font-mono text-sky-300 ml-2">{credential.subject}</span>
                        </li>
                        <li className="text-zinc-200">
                            <strong>Emisor:</strong>
                            <span className="text-zinc-100 ml-2">{displayData.issuerName}</span>
                        </li>
                    </ul>
                </InfoCard>

                <InfoCard title="Estado de verificación">
                    <ul className="space-y-2">
                        <li className="flex justify-between">
                            <span>Existe:</span>
                            <span className={verification.exists ? "text-emerald-300" : "text-red-300"}>
                                {verification.exists ? 'true' : 'false'}
                            </span>
                        </li>
                        <li className="flex justify-between">
                            <span>En blockchain:</span>
                            <span className={verification.existsOnChain ? "text-emerald-300" : "text-red-300"}>
                                {verification.existsOnChain ? 'true' : 'false'}
                            </span>
                        </li>
                        <li className="flex justify-between">
                            <span>Hash válido:</span>
                            <span className={verification.hashMatches ? "text-emerald-300" : "text-red-300"}>
                                {verification.hashMatches ? 'true' : 'false'}
                            </span>
                        </li>
                        <li className="flex justify-between">
                            <span>Revocada:</span>
                            <span className={verification.revoked ? "text-red-300" : "text-zinc-400"}>
                                {verification.revoked ? 'true' : 'false'}
                            </span>
                        </li>
                        <li className="flex justify-between">
                            <span>Expirada:</span>
                            <span className={verification.expired ? "text-red-300" : "text-zinc-400"}>
                                {verification.expired ? 'true' : 'false'}
                            </span>
                        </li>
                        <li className="flex justify-between">
                            <span>Estado final:</span>
                            <span className={verification.valid ? "text-emerald-300" : "text-red-300"}>
                                {displayData.status}
                            </span>
                        </li>
                    </ul>
                </InfoCard>
            </section>

            <section className="grid gap-4 md:grid-cols-2">
                <InfoCard title="Fechas importantes">
                    <ul className="space-y-2">
                        <li className="text-zinc-200">
                            <strong>Emitida:</strong>
                            <span className="text-zinc-100 ml-2">{displayData.issuedAtFormatted}</span>
                        </li>
                        {credential.expiresAt && (
                            <li className="text-zinc-200">
                                <strong>Expira:</strong>
                                <span className="text-zinc-100 ml-2">{displayData.expiresAtFormatted}</span>
                            </li>
                        )}
                    </ul>
                </InfoCard>

                <InfoCard title="Metadatos adicionales">
                    {credential.metadata ? (
                        <ul className="space-y-2 text-sm">
                            {credential.metadata.course && (
                                <li><strong>Curso:</strong> {credential.metadata.course}</li>
                            )}
                            {credential.metadata.hours && (
                                <li><strong>Horas:</strong> {credential.metadata.hours}h</li>
                            )}
                            {credential.metadata.project && (
                                <li><strong>Proyecto:</strong> {credential.metadata.project}</li>
                            )}
                            {credential.metadata.grade && (
                                <li><strong>Calificación:</strong> {credential.metadata.grade}</li>
                            )}
                            {credential.metadata.notes && (
                                <li><strong>Notas:</strong> {credential.metadata.notes}</li>
                            )}
                        </ul>
                    ) : (
                        <div className="text-zinc-400">No hay metadatos adicionales</div>
                    )}
                </InfoCard>
            </section>

            <PlaceholderPanel>
                <div className="space-y-2 text-sm">
                    <p>
                        <strong>Hash del documento:</strong>
                    </p>
                    <p className="font-mono text-xs break-all bg-zinc-800/50 p-2 rounded">
                        {credential.documentHash}
                    </p>
                    <p className="text-zinc-400">
                        * Este hash representa la integridad criptográfica del documento asociado
                    </p>
                </div>
            </PlaceholderPanel>
        </div>
    );
}
