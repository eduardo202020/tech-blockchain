'use client';

// Función para generar hash de credencial
export function generateCredentialHash(credential: {
    subject: string;
    type: string;
    title: string;
    description: string;
    issuedAt: Date;
}): string {
    const data = JSON.stringify({
        subject: credential.subject,
        type: credential.type,
        title: credential.title,
        description: credential.description,
        issuedAt: credential.issuedAt.toISOString(),
    });

    // En un entorno real, usarías una librería de hash como crypto-js
    // Por ahora usamos un hash simple basado en el contenido
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
        const char = data.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convertir a 32bit integer
    }

    return Math.abs(hash).toString(16);
}

// Función para validar dirección Ethereum
export function isValidEthereumAddress(address: string): boolean {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
}

// Función para formatear dirección
export function formatAddress(address: string): string {
    if (!isValidEthereumAddress(address)) return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

// Función para formatear fecha para contrato (timestamp en segundos)
export function dateToTimestamp(date: Date): number {
    return Math.floor(date.getTime() / 1000);
}

// Función para convertir timestamp de contrato a Date
export function timestampToDate(timestamp: number): Date {
    return new Date(timestamp * 1000);
}