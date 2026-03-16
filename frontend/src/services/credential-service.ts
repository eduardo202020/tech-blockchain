// Servicios para la gestión de credenciales
'use client';

import {
    Credential,
    CredentialVerificationResult,
    CreateCredentialRequest,
    CredentialStatus,
    CredentialType
} from '@/types/credentials';
import { createPublicClient, http } from 'viem';
import { VERIFIABLE_CREDENTIALS_ABI, VERIFIABLE_CREDENTIALS_ADDRESS } from '@/config/contract';

const CURRENT_USER_ADDRESS = '0xA13D498472B35DbE7F2a5bC3A992f192f92f1234';

const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || '99911155111');
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || '';

const publicClient = createPublicClient({
    chain: {
        id: CHAIN_ID,
        name: 'TechLab TestNet',
        nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
        rpcUrls: { default: { http: [RPC_URL] } },
    },
    transport: http(RPC_URL),
});

function parseCredentialId(credentialId: string): bigint {
    const normalized = credentialId.trim();
    if (!normalized) {
        throw new Error('ID de credencial requerido');
    }

    if (/^CRED-\d{4}-(\d+)$/.test(normalized)) {
        const suffix = normalized.split('-').pop() || '';
        return BigInt(Number(suffix));
    }

    const numericId = Number(normalized);
    if (!Number.isFinite(numericId) || numericId <= 0) {
        throw new Error('El ID debe ser numérico (ejemplo: 1)');
    }

    return BigInt(numericId);
}

function toCredentialType(type: string): CredentialType {
    if (type === 'rol' || type === 'capacitacion' || type === 'participacion' || type === 'certificacion') {
        return type;
    }
    return 'participacion';
}

async function readIssuerName(address: string): Promise<string> {
    try {
        const issuer = await publicClient.readContract({
            address: VERIFIABLE_CREDENTIALS_ADDRESS,
            abi: VERIFIABLE_CREDENTIALS_ABI,
            functionName: 'issuers',
            args: [address as `0x${string}`],
        });
        return issuer?.[1] || 'Emisor desconocido';
    } catch {
        return 'Emisor desconocido';
    }
}

async function readCredentialFromChain(id: bigint): Promise<Credential | null> {
    try {
        const chainCredential = await publicClient.readContract({
            address: VERIFIABLE_CREDENTIALS_ADDRESS,
            abi: VERIFIABLE_CREDENTIALS_ABI,
            functionName: 'getCredential',
            args: [id],
        });

        const issuerName = await readIssuerName(chainCredential.issuer);
        const credentialNumber = Number(chainCredential.id);

        return {
            credentialId: String(credentialNumber),
            subject: chainCredential.recipient,
            type: toCredentialType(chainCredential.credentialType),
            issuer: issuerName,
            issuedAt: new Date(Number(chainCredential.issuedAt) * 1000),
            expiresAt: new Date(Number(chainCredential.expiresAt) * 1000),
            revoked: chainCredential.isRevoked,
            documentHash: chainCredential.credentialHash,
            title: chainCredential.title,
            description: chainCredential.description || undefined,
            metadata: {
                documentUrl: chainCredential.pdfUrl || undefined,
            },
        };
    } catch {
        return null;
    }
}

export class CredentialService {

    static initializeApp(): void { }

    // Operaciones para Administradores
    static issueCredential(request: CreateCredentialRequest): Promise<Credential> {
        return Promise.reject(new Error('La emisión ahora se realiza con wallet conectada en el panel Admin.'));
    }

    static revokeCredential(credentialId: string): Promise<boolean> {
        return Promise.reject(new Error('La revocación ahora se realiza con wallet conectada en el panel Admin.'));
    }

    static async getAllCredentials(): Promise<Credential[]> {
        const ids = await publicClient.readContract({
            address: VERIFIABLE_CREDENTIALS_ADDRESS,
            abi: VERIFIABLE_CREDENTIALS_ABI,
            functionName: 'getAllCredentials',
        });

        const credentials = await Promise.all(ids.map((id) => readCredentialFromChain(id)));
        return credentials.filter((credential): credential is Credential => credential !== null);
    }

    // Operaciones para Usuarios
    static async getMyCredentials(userAddress?: string): Promise<Credential[]> {
        const address = (userAddress || CURRENT_USER_ADDRESS) as `0x${string}`;
        const ids = await publicClient.readContract({
            address: VERIFIABLE_CREDENTIALS_ADDRESS,
            abi: VERIFIABLE_CREDENTIALS_ABI,
            functionName: 'getCredentialsByRecipient',
            args: [address],
        });

        const credentials = await Promise.all(ids.map((id) => readCredentialFromChain(id)));
        return credentials.filter((credential): credential is Credential => credential !== null);
    }

    static async getCredential(credentialId: string): Promise<Credential | null> {
        const parsedId = parseCredentialId(credentialId);
        return readCredentialFromChain(parsedId);
    }

    // Operaciones de Verificación
    static async verifyCredential(credentialId: string): Promise<CredentialVerificationResult> {
        const parsedId = parseCredentialId(credentialId);
        const credential = await readCredentialFromChain(parsedId);

        if (!credential) {
            return {
                credentialId,
                exists: false,
                existsOnChain: false,
                hashMatches: false,
                revoked: false,
                expired: false,
                valid: false,
                verifiedAt: new Date(),
            };
        }

        const isValid = await publicClient.readContract({
            address: VERIFIABLE_CREDENTIALS_ADDRESS,
            abi: VERIFIABLE_CREDENTIALS_ABI,
            functionName: 'isValidCredential',
            args: [parsedId],
        });

        const hashMatches = await publicClient.readContract({
            address: VERIFIABLE_CREDENTIALS_ADDRESS,
            abi: VERIFIABLE_CREDENTIALS_ABI,
            functionName: 'verifyCredentialHash',
            args: [parsedId, credential.documentHash],
        });

        const expired = !!credential.expiresAt && credential.expiresAt.getTime() < Date.now();

        return {
            credentialId: String(parsedId),
            exists: true,
            existsOnChain: true,
            hashMatches,
            revoked: credential.revoked,
            expired,
            valid: Boolean(isValid),
            credential,
            verifiedAt: new Date(),
        };
    }

    // Utilidades
    static getCredentialStatus(credential: Credential): CredentialStatus {
        if (credential.revoked) {
            return 'Revocada';
        }
        if (credential.expiresAt && credential.expiresAt.getTime() < Date.now()) {
            return 'Expirada';
        }
        return 'Válida';
    }

    static formatCredentialForDisplay(credential: Credential) {
        return {
            ...credential,
            status: this.getCredentialStatus(credential),
            issuerName: credential.issuer || 'Emisor desconocido',
            issuedAtFormatted: credential.issuedAt.toLocaleDateString('es-ES'),
            expiresAtFormatted: credential.expiresAt?.toLocaleDateString('es-ES'),
            subjectShort: `${credential.subject.slice(0, 6)}...${credential.subject.slice(-4)}`
        };
    }

    static getCredentialTypeDisplayName(type: CredentialType): string {
        const displayNames = {
            rol: 'Rol',
            capacitacion: 'Capacitación',
            participacion: 'Participación',
            certificacion: 'Certificación'
        };

        return displayNames[type] || type;
    }

    // Simulación de conexión a wallet
    static getCurrentUserAddress(): string {
        return CURRENT_USER_ADDRESS;
    }

    static getCurrentIssuerAddress(): string {
        return '';
    }

    static isCurrentUserAuthorizedIssuer(): boolean {
        return false;
    }
}

// Hook para usar en componentes React
export function useCredentials() {
    // Este sería un hook más complejo en una implementación real con estado
    return {
        service: CredentialService,
        currentUser: CredentialService.getCurrentUserAddress(),
        isAuthorizedIssuer: CredentialService.isCurrentUserAuthorizedIssuer()
    };
}

// Inicializar la app cuando se importa
if (typeof window !== 'undefined') {
    CredentialService.initializeApp();
}