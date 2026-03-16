// Tipos para el sistema de credenciales verificables
export interface Credential {
    // Datos on-chain
    credentialId: string;
    subject: string; // address del usuario
    type: CredentialType;
    issuer: string; // address institucional
    issuedAt: Date;
    expiresAt?: Date; // opcional
    revoked: boolean;
    documentHash: string; // hash del documento o metadata

    // Datos adicionales (off-chain)
    title: string;
    description?: string;
    metadata?: CredentialMetadata;
}

export type CredentialType = 'rol' | 'capacitacion' | 'participacion' | 'certificacion';

export interface CredentialMetadata {
    // Datos extendidos 
    course?: string;
    hours?: number;
    project?: string;
    notes?: string;
    grade?: string;
    documentUrl?: string; // enlace al PDF/imagen
    institutionalSignature?: string;
    template?: string;
}

export interface CredentialVerificationResult {
    credentialId: string;
    exists: boolean;
    existsOnChain: boolean;
    hashMatches: boolean;
    revoked: boolean;
    expired: boolean;
    valid: boolean;
    credential?: Credential;
    verifiedAt: Date;
}

export interface CreateCredentialRequest {
    subject: string;
    type: CredentialType;
    title: string;
    description?: string;
    metadata?: CredentialMetadata;
    expiresAt?: Date;
    documentFile?: File; // para calcular hash
}

export interface IssuerInfo {
    address: string;
    name: string;
    role: string;
    authorized: boolean;
}

// Estados posibles de una credencial
export type CredentialStatus = 'Válida' | 'Revocada' | 'Expirada' | 'Pendiente';

// Ejemplos de títulos según el tipo
export const CREDENTIAL_EXAMPLES = {
    rol: ['Investigador activo en Blockchain – 2026', 'Encargado de almacén – 2026'],
    capacitacion: ['Capacitación: seguridad en laboratorio – aprobado', 'Curso de Blockchain Avanzado'],
    participacion: ['Participante Tech Lab 2026', 'Miembro activo del proyecto'],
    certificacion: ['Horas certificadas en Centro 3D – 20h', 'Certificación profesional']
} as const;