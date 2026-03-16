'use client';

import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { VERIFIABLE_CREDENTIALS_ABI, VERIFIABLE_CREDENTIALS_ADDRESS } from '@/config/contract';
import { techlabTestnet } from '@/config/blockchain';

export type BlockchainCredential = {
    id: number;
    credentialHash: string;
    recipient: string;
    issuer: string;
    credentialType: string;
    title: string;
    description: string;
    pdfUrl: string;
    issuedAt: number;
    expiresAt: number;
    isRevoked: boolean;
    exists: boolean;
};

export type BlockchainIssuer = {
    issuerAddress: string;
    name: string;
    department: string;
    position: string;
    isAuthorized: boolean;
    exists: boolean;
};

// Hook para leer credencial por ID
export function useGetCredential(credentialId?: number) {
    return useReadContract({
        chainId: techlabTestnet.id,
        address: VERIFIABLE_CREDENTIALS_ADDRESS,
        abi: VERIFIABLE_CREDENTIALS_ABI,
        functionName: 'getCredential',
        args: credentialId !== undefined ? [BigInt(credentialId)] : undefined,
        query: {
            enabled: credentialId !== undefined && credentialId > 0,
        }
    });
}

// Hook para leer todas las credenciales
export function useGetAllCredentials() {
    return useReadContract({
        chainId: techlabTestnet.id,
        address: VERIFIABLE_CREDENTIALS_ADDRESS,
        abi: VERIFIABLE_CREDENTIALS_ABI,
        functionName: 'getAllCredentials',
    });
}

// Hook para leer credenciales por recipient
export function useGetCredentialsByRecipient(address?: string) {
    return useReadContract({
        chainId: techlabTestnet.id,
        address: VERIFIABLE_CREDENTIALS_ADDRESS,
        abi: VERIFIABLE_CREDENTIALS_ABI,
        functionName: 'getCredentialsByRecipient',
        args: address ? [address as `0x${string}`] : undefined,
        query: {
            enabled: !!address,
        }
    });
}

// Hook para leer credenciales por issuer
export function useGetCredentialsByIssuer(address?: string) {
    return useReadContract({
        chainId: techlabTestnet.id,
        address: VERIFIABLE_CREDENTIALS_ADDRESS,
        abi: VERIFIABLE_CREDENTIALS_ABI,
        functionName: 'getCredentialsByIssuer',
        args: address ? [address as `0x${string}`] : undefined,
        query: {
            enabled: !!address,
        }
    });
}

// Hook para validar credencial
export function useIsValidCredential(credentialId?: number) {
    return useReadContract({
        chainId: techlabTestnet.id,
        address: VERIFIABLE_CREDENTIALS_ADDRESS,
        abi: VERIFIABLE_CREDENTIALS_ABI,
        functionName: 'isValidCredential',
        args: credentialId !== undefined ? [BigInt(credentialId)] : undefined,
        query: {
            enabled: credentialId !== undefined && credentialId > 0,
        }
    });
}

// Hook para leer información de issuer
export function useGetIssuer(address?: string) {
    return useReadContract({
        chainId: techlabTestnet.id,
        address: VERIFIABLE_CREDENTIALS_ADDRESS,
        abi: VERIFIABLE_CREDENTIALS_ABI,
        functionName: 'issuers',
        args: address ? [address as `0x${string}`] : undefined,
        query: {
            enabled: !!address,
        }
    });
}

// Hook para obtener todos los issuers
export function useGetAllIssuers() {
    return useReadContract({
        chainId: techlabTestnet.id,
        address: VERIFIABLE_CREDENTIALS_ADDRESS,
        abi: VERIFIABLE_CREDENTIALS_ABI,
        functionName: 'getAllIssuers',
    });
}

// Hook para obtener estadísticas
export function useGetStats() {
    return useReadContract({
        chainId: techlabTestnet.id,
        address: VERIFIABLE_CREDENTIALS_ADDRESS,
        abi: VERIFIABLE_CREDENTIALS_ABI,
        functionName: 'getStats',
    });
}

// Hook para emitir credencial
export function useIssueCredential() {
    const { writeContractAsync, data: hash, isPending, error } = useWriteContract();

    const issueCredential = async (params: {
        recipient: string;
        credentialType: string;
        title: string;
        description: string;
        pdfUrl: string;
        credentialHash: string;
        expiresAt: Date;
    }) => {
        const expiresAtSeconds = Math.floor(params.expiresAt.getTime() / 1000);

        return writeContractAsync({
            chainId: techlabTestnet.id,
            address: VERIFIABLE_CREDENTIALS_ADDRESS,
            abi: VERIFIABLE_CREDENTIALS_ABI,
            functionName: 'issueCredential',
            args: [
                params.recipient as `0x${string}`,
                params.credentialType,
                params.title,
                params.description,
                params.pdfUrl,
                params.credentialHash,
                BigInt(expiresAtSeconds),
            ],
        });
    };

    return {
        issueCredential,
        hash,
        isPending,
        error
    };
}

// Hook para revocar credencial
export function useRevokeCredential() {
    const { writeContractAsync, data: hash, isPending, error } = useWriteContract();

    const revokeCredential = async (credentialId: number, reason: string) => {
        return writeContractAsync({
            chainId: techlabTestnet.id,
            address: VERIFIABLE_CREDENTIALS_ADDRESS,
            abi: VERIFIABLE_CREDENTIALS_ABI,
            functionName: 'revokeCredential',
            args: [BigInt(credentialId), reason],
        });
    };

    return {
        revokeCredential,
        hash,
        isPending,
        error
    };
}

// Hook para autorizar issuer (solo owner)
export function useAuthorizeIssuer() {
    const { writeContract, data: hash, isPending, error } = useWriteContract();

    const authorizeIssuer = async (params: {
        issuer: string;
        name: string;
        department: string;
        position: string;
    }) => {
        writeContract({
            chainId: techlabTestnet.id,
            address: VERIFIABLE_CREDENTIALS_ADDRESS,
            abi: VERIFIABLE_CREDENTIALS_ABI,
            functionName: 'authorizeIssuer',
            args: [
                params.issuer as `0x${string}`,
                params.name,
                params.department,
                params.position,
            ],
        });
    };

    return {
        authorizeIssuer,
        hash,
        isPending,
        error
    };
}

// Hook para esperar por transacción
export function useWaitForTransaction(hash?: `0x${string}`) {
    return useWaitForTransactionReceipt({
        hash,
        query: {
            enabled: !!hash,
        }
    });
}