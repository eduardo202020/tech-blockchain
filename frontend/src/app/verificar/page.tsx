'use client';

import { useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { FormField } from "@/components/ui/form-field";
import { InfoCard } from "@/components/ui/info-card";
import { PlaceholderPanel } from "@/components/ui/placeholder-panel";
import { SectionHeader } from "@/components/ui/section-header";
import { TextInput } from "@/components/ui/text-input";
import { CredentialService } from "@/services/credential-service";
import { CredentialVerificationResult } from "@/types/credentials";

export default function VerificarPage() {
    const [credentialId, setCredentialId] = useState('');
    const [verificationResult, setVerificationResult] = useState<CredentialVerificationResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleVerification = async () => {
        if (!credentialId.trim()) {
            setError('Por favor ingresa un ID de credencial válido');
            return;
        }

        setLoading(true);
        setError(null);
        setVerificationResult(null);

        try {
            const result = await CredentialService.verifyCredential(credentialId.trim());
            setVerificationResult(result);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Error desconocido';
            setError(`Error en verificación: ${errorMessage}`);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleVerification();
        }
    };

    return (
        <div className="space-y-6">
            <SectionHeader
                title="Verificar credencial"
                description="Ingresa el ID de una credencial para validar su autenticidad y estado en tiempo real."
            />

            <PlaceholderPanel>
                <FormField label="ID de credencial">
                    <TextInput
                        placeholder="Ej: 1"
                        value={credentialId}
                        onChange={(e) => setCredentialId(e.target.value)}
                        onKeyPress={handleKeyPress}
                    />
                </FormField>
                <div className="mt-3">
                    <ActionButton
                        label={loading ? "Verificando..." : "Verificar credencial"}
                        onClick={handleVerification}
                        disabled={loading || !credentialId.trim()}
                    />
                </div>

                {error && (
                    <div className="mt-4 p-4 bg-red-900/30 border border-red-600/30 rounded-lg text-red-200">
                        {error}
                    </div>
                )}
            </PlaceholderPanel>

            {verificationResult && (
                <section className="space-y-4">
                    <h2 className="text-lg font-semibold text-zinc-200">
                        Resultado de verificación para: <span className="font-mono text-sky-300">{verificationResult.credentialId}</span>
                    </h2>

                    <div className="grid gap-4 md:grid-cols-2">
                        <InfoCard title={`Estado: ${verificationResult.valid ? '✅ Válida' : '❌ No válida'}`}>
                            <ul className="space-y-2">
                                <li className="flex justify-between">
                                    <span>Existe:</span>
                                    <span className={verificationResult.exists ? "text-emerald-300" : "text-red-300"}>
                                        {verificationResult.exists ? 'true' : 'false'}
                                    </span>
                                </li>
                                <li className="flex justify-between">
                                    <span>En blockchain:</span>
                                    <span className={verificationResult.existsOnChain ? "text-emerald-300" : "text-red-300"}>
                                        {verificationResult.existsOnChain ? 'true' : 'false'}
                                    </span>
                                </li>
                                <li className="flex justify-between">
                                    <span>Hash válido:</span>
                                    <span className={verificationResult.hashMatches ? "text-emerald-300" : "text-red-300"}>
                                        {verificationResult.hashMatches ? 'true' : 'false'}
                                    </span>
                                </li>
                                <li className="flex justify-between">
                                    <span>Revocada:</span>
                                    <span className={verificationResult.revoked ? "text-red-300" : "text-zinc-400"}>
                                        {verificationResult.revoked ? 'true' : 'false'}
                                    </span>
                                </li>
                                <li className="flex justify-between">
                                    <span>Expirada:</span>
                                    <span className={verificationResult.expired ? "text-red-300" : "text-zinc-400"}>
                                        {verificationResult.expired ? 'true' : 'false'}
                                    </span>
                                </li>
                            </ul>
                        </InfoCard>

                        {verificationResult.credential && (
                            <InfoCard title="Detalles de la credencial">
                                <ul className="space-y-2 text-sm">
                                    <li>
                                        <strong>Título:</strong>
                                        <div className="mt-1">{verificationResult.credential.title}</div>
                                    </li>
                                    <li>
                                        <strong>Tipo:</strong>
                                        <span className="ml-2">
                                            {CredentialService.getCredentialTypeDisplayName(verificationResult.credential.type)}
                                        </span>
                                    </li>
                                    <li>
                                        <strong>Beneficiario:</strong>
                                        <div className="font-mono text-xs mt-1">{verificationResult.credential.subject}</div>
                                    </li>
                                    <li>
                                        <strong>Emitida:</strong>
                                        <span className="ml-2">{verificationResult.credential.issuedAt.toLocaleDateString('es-ES')}</span>
                                    </li>
                                    {verificationResult.credential.expiresAt && (
                                        <li>
                                            <strong>Expira:</strong>
                                            <span className="ml-2">{verificationResult.credential.expiresAt.toLocaleDateString('es-ES')}</span>
                                        </li>
                                    )}
                                    <li>
                                        <strong>Hash:</strong>
                                        <div className="font-mono text-xs mt-1 break-all">{verificationResult.credential.documentHash}</div>
                                    </li>
                                </ul>
                            </InfoCard>
                        )}
                    </div>

                    <div className="text-xs text-zinc-500">
                        Verificación realizada el: {verificationResult.verifiedAt.toLocaleString('es-ES')}
                    </div>
                </section>
            )}

            {!verificationResult && !loading && (
                <section className="space-y-3">
                    <h2 className="text-base font-semibold text-zinc-200">Ejemplos de IDs on-chain</h2>

                    <div className="grid gap-4 md:grid-cols-2">
                        <InfoCard title="Credenciales de ejemplo para probar">
                            <ul className="space-y-2 text-sm">
                                <li>
                                    <button
                                        onClick={() => setCredentialId('1')}
                                        className="font-mono text-sky-300 hover:text-sky-200 underline"
                                    >
                                        1
                                    </button> - Primera credencial emitida
                                </li>
                            </ul>
                        </InfoCard>

                        <InfoCard title="Cómo funciona">
                            <ul className="space-y-1 text-sm text-zinc-300">
                                <li>• Verifica existencia en blockchain</li>
                                <li>• Comprueba integridad del hash</li>
                                <li>• Valida estado (revocada/expirada)</li>
                                <li>• Muestra detalles de la credencial</li>
                            </ul>
                        </InfoCard>
                    </div>
                </section>
            )}
        </div>
    );
}