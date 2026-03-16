// Sistema de almacenamiento para credenciales usando localStorage
// Simula tanto la blockchain como la base de datos
import { Credential, CredentialVerificationResult, CreateCredentialRequest, IssuerInfo, CredentialStatus } from '@/types/credentials';

const STORAGE_KEYS = {
    CREDENTIALS: 'tech_lab_credentials',
    ISSUERS: 'tech_lab_issuers',
    CREDENTIAL_COUNTER: 'tech_lab_credential_counter'
} as const;

// Función para generar hash simulado
function generateHash(content: string): string {
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
        const char = content.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
    }
    return '0x' + Math.abs(hash).toString(16).padStart(8, '0');
}

// Función para generar ID de credencial
function generateCredentialId(): string {
    const counter = getCredentialCounter();
    const newCounter = counter + 1;
    localStorage.setItem(STORAGE_KEYS.CREDENTIAL_COUNTER, newCounter.toString());
    return `CRED-${new Date().getFullYear()}-${newCounter.toString().padStart(4, '0')}`;
}

function getCredentialCounter(): number {
    const counter = localStorage.getItem(STORAGE_KEYS.CREDENTIAL_COUNTER);
    return counter ? parseInt(counter, 10) : 0;
}

// Storage para credenciales (simula blockchain + DB)
export class CredentialStorage {

    static getAllCredentials(): Credential[] {
        const stored = localStorage.getItem(STORAGE_KEYS.CREDENTIALS);
        if (!stored) return [];

        try {
            const credentials = JSON.parse(stored) as Credential[];
            return credentials.map(c => ({
                ...c,
                issuedAt: new Date(c.issuedAt),
                expiresAt: c.expiresAt ? new Date(c.expiresAt) : undefined
            }));
        } catch {
            return [];
        }
    }

    static getCredential(credentialId: string): Credential | null {
        const credentials = this.getAllCredentials();
        return credentials.find(c => c.credentialId === credentialId) || null;
    }

    static getCredentialsBySubject(subject: string): Credential[] {
        const credentials = this.getAllCredentials();
        return credentials.filter(c => c.subject.toLowerCase() === subject.toLowerCase());
    }

    static saveCredential(credential: Credential): void {
        const credentials = this.getAllCredentials();
        const existingIndex = credentials.findIndex(c => c.credentialId === credential.credentialId);

        if (existingIndex >= 0) {
            credentials[existingIndex] = credential;
        } else {
            credentials.push(credential);
        }

        localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(credentials));
    }

    static createCredential(request: CreateCredentialRequest, issuer: string): Credential {
        // Generar hash del documento (simulado)
        const documentContent = JSON.stringify({
            subject: request.subject,
            type: request.type,
            title: request.title,
            description: request.description,
            metadata: request.metadata,
            timestamp: Date.now()
        });

        const credential: Credential = {
            credentialId: generateCredentialId(),
            subject: request.subject,
            type: request.type,
            issuer,
            issuedAt: new Date(),
            expiresAt: request.expiresAt,
            revoked: false,
            documentHash: generateHash(documentContent),
            title: request.title,
            description: request.description,
            metadata: request.metadata
        };

        this.saveCredential(credential);
        return credential;
    }

    static revokeCredential(credentialId: string): boolean {
        const credential = this.getCredential(credentialId);
        if (!credential) return false;

        credential.revoked = true;
        this.saveCredential(credential);
        return true;
    }

    static verifyCredential(credentialId: string): CredentialVerificationResult {
        const credential = this.getCredential(credentialId);
        const now = new Date();

        if (!credential) {
            return {
                credentialId,
                exists: false,
                existsOnChain: false,
                hashMatches: false,
                revoked: false,
                expired: false,
                valid: false,
                verifiedAt: now
            };
        }

        // Verificar hash (simulado - en producción compararía con documento real)
        const expectedHash = generateHash(JSON.stringify({
            subject: credential.subject,
            type: credential.type,
            title: credential.title,
            description: credential.description,
            metadata: credential.metadata
        }));

        const hashMatches = credential.documentHash.includes(expectedHash.slice(2, 8)); // Simulado
        const expired = credential.expiresAt ? credential.expiresAt < now : false;
        const valid = hashMatches && !credential.revoked && !expired;

        return {
            credentialId,
            exists: true,
            existsOnChain: true, // Simulado
            hashMatches,
            revoked: credential.revoked,
            expired,
            valid,
            credential,
            verifiedAt: now
        };
    }

    static getCredentialStatus(credential: Credential): CredentialStatus {
        if (credential.revoked) return 'Revocada';

        const now = new Date();
        if (credential.expiresAt && credential.expiresAt < now) {
            return 'Expirada';
        }

        return 'Válida';
    }
}

// Storage para emisores autorizados
export class IssuerStorage {

    static getAllIssuers(): IssuerInfo[] {
        const stored = localStorage.getItem(STORAGE_KEYS.ISSUERS);
        if (!stored) {
            // Crear emisor por defecto directamente sin usar saveIssuer
            const defaultIssuer: IssuerInfo = {
                address: '0x1234567890abcdef1234567890abcdef12345678',
                name: 'Tech Lab OTI',
                role: 'Institución Principal',
                authorized: true
            };

            // Guardar directamente en localStorage para evitar recursión
            localStorage.setItem(STORAGE_KEYS.ISSUERS, JSON.stringify([defaultIssuer]));
            return [defaultIssuer];
        }

        try {
            return JSON.parse(stored) as IssuerInfo[];
        } catch {
            return [];
        }
    }

    static getIssuer(address: string): IssuerInfo | null {
        const issuers = this.getAllIssuers();
        return issuers.find(i => i.address.toLowerCase() === address.toLowerCase()) || null;
    }

    static saveIssuer(issuer: IssuerInfo): void {
        const stored = localStorage.getItem(STORAGE_KEYS.ISSUERS);
        let issuers: IssuerInfo[] = [];

        // Obtener issuers directamente del localStorage para evitar recursión
        if (stored) {
            try {
                issuers = JSON.parse(stored) as IssuerInfo[];
            } catch {
                issuers = [];
            }
        }

        const existingIndex = issuers.findIndex(i => i.address.toLowerCase() === issuer.address.toLowerCase());

        if (existingIndex >= 0) {
            issuers[existingIndex] = issuer;
        } else {
            issuers.push(issuer);
        }

        localStorage.setItem(STORAGE_KEYS.ISSUERS, JSON.stringify(issuers));
    }

    static isAuthorizedIssuer(address: string): boolean {
        const issuer = this.getIssuer(address);
        return issuer?.authorized ?? false;
    }
}

// Función utilitaria para inicializar datos de demo
export function initializeDemoData(): void {
    const existingCredentials = CredentialStorage.getAllCredentials();

    if (existingCredentials.length === 0) {
        // Crear credenciales de demo
        const demoCredentials: CreateCredentialRequest[] = [
            {
                subject: '0xA13D498472B35DbE7F2a5bC3A992f192f92f1234',
                type: 'participacion',
                title: 'Investigador activo en Blockchain – 2026',
                description: 'Participación activa en proyecto de investigación blockchain',
                metadata: {
                    project: 'Blockchain Research 2026',
                    hours: 40,
                    notes: 'Contribuciones significativas al proyecto'
                }
            },
            {
                subject: '0xC332741b88FC89f911aa2bb8e11aa4567890abcd',
                type: 'rol',
                title: 'Encargado de almacén – 2026',
                description: 'Responsable del almacén del Tech Lab',
                metadata: {
                    course: 'Gestión de inventarios',
                    notes: 'Certificación aprobada con excelencia'
                }
            },
            {
                subject: '0xF6b1729814532c09876543210987654321098765',
                type: 'capacitacion',
                title: 'Capacitación: seguridad en laboratorio – aprobado',
                description: 'Curso completo de seguridad en laboratorio',
                metadata: {
                    course: 'Seguridad en laboratorio',
                    hours: 8,
                    grade: 'Aprobado'
                }
            }
        ];

        const defaultIssuer = '0x1234567890abcdef1234567890abcdef12345678';

        demoCredentials.forEach(req => {
            CredentialStorage.createCredential(req, defaultIssuer);
        });

        console.log('Demo credentials initialized');
    }
}