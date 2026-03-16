import axios, { AxiosResponse } from 'axios';

// Configuración base de la API
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Crear instancia de axios con configuración base
const apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor para manejar errores globalmente
apiClient.interceptors.response.use(
    (response: AxiosResponse) => response,
    (error) => {
        console.error('API Error:', error.response?.data || error.message);
        return Promise.reject(error);
    }
);

// Tipos para las respuestas de la API
export interface ApiCredential {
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
}

export interface ApiIssuer {
    address: string;
    name: string;
    department: string;
    position: string;
    isAuthorized: boolean;
    exists: boolean;
}

export interface ContractStats {
    totalCredentials: number;
    totalIssuers: number;
    activeCredentials: number;
}

export interface ContractInfo {
    contractAddress: string;
    network: string;
    chainId: number;
    rpcUrl: string;
}

export interface HealthStatus {
    api: string;
    blockchain: string;
    contract: string;
    timestamp: string;
    blockchain_error?: string;
    latest_block?: number;
    contract_owner?: string;
}

export interface ApiInvestigador {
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

export interface ApiAdminAccess {
    wallet_address: string;
    found_investigador: boolean;
    username?: string;
    full_name?: string;
    role?: string;
    is_admin_role: boolean;
    is_authorized_issuer: boolean;
    can_access_admin: boolean;
}

// Servicios de la API
export const apiService = {
    // Estado del sistema
    async getHealth(): Promise<HealthStatus> {
        const response = await apiClient.get<HealthStatus>('/health');
        return response.data;
    },

    async getContractInfo(): Promise<ContractInfo> {
        const response = await apiClient.get<ContractInfo>('/contract/info');
        return response.data;
    },

    async getContractStats(): Promise<ContractStats> {
        const response = await apiClient.get<ContractStats>('/contract/stats');
        return response.data;
    },

    // Credenciales
    async getCredential(credentialId: number): Promise<ApiCredential> {
        const response = await apiClient.get<ApiCredential>(`/credentials/${credentialId}`);
        return response.data;
    },

    async getAllCredentials(): Promise<{ credentialIds: number[]; count: number }> {
        const response = await apiClient.get<{ credentialIds: number[]; count: number }>('/credentials');
        return response.data;
    },

    async getRecipientCredentials(address: string): Promise<{ recipient: string; credentialIds: number[]; count: number }> {
        const response = await apiClient.get<{ recipient: string; credentialIds: number[]; count: number }>(`/credentials/recipient/${address}`);
        return response.data;
    },

    async validateCredential(credentialId: number): Promise<{ credentialId: number; isValid: boolean; validatedAt: string }> {
        const response = await apiClient.post<{ credentialId: number; isValid: boolean; validatedAt: string }>(`/credentials/validate/${credentialId}`);
        return response.data;
    },

    // Emisores
    async getAllIssuers(): Promise<{ issuers: ApiIssuer[]; count: number }> {
        const response = await apiClient.get<{ issuers: ApiIssuer[]; count: number }>('/issuers');
        return response.data;
    },

    // Investigadores
    async getAllInvestigadores(): Promise<ApiInvestigador[]> {
        const response = await apiClient.get<ApiInvestigador[]>('/investigadores');
        return response.data;
    },

    async updateInvestigadorWallet(investigadorId: string, walletAddress: string): Promise<ApiInvestigador> {
        const response = await apiClient.put<ApiInvestigador>(`/investigadores/${investigadorId}/wallet`, {
            wallet_address: walletAddress,
        });
        return response.data;
    },

    async getAdminAccess(walletAddress: string): Promise<ApiAdminAccess> {
        const response = await apiClient.get<ApiAdminAccess>(`/auth/admin-access/${walletAddress}`);
        return response.data;
    },

    // Utilidades
    async checkApiConnection(): Promise<boolean> {
        try {
            await apiClient.get('/');
            return true;
        } catch (error) {
            return false;
        }
    },

    // Obtener múltiples credenciales por IDs
    async getCredentialsBatch(credentialIds: number[]): Promise<ApiCredential[]> {
        const promises = credentialIds.map(id => this.getCredential(id));
        try {
            const results = await Promise.allSettled(promises);
            return results
                .filter((result): result is PromiseFulfilledResult<ApiCredential> => result.status === 'fulfilled')
                .map(result => result.value);
        } catch (error) {
            console.error('Error fetching credentials batch:', error);
            return [];
        }
    },

    // Obtener credenciales de un usuario con detalles completos
    async getUserCredentialsWithDetails(address: string): Promise<ApiCredential[]> {
        try {
            const { credentialIds } = await this.getRecipientCredentials(address);
            return await this.getCredentialsBatch(credentialIds);
        } catch (error) {
            console.error('Error fetching user credentials:', error);
            return [];
        }
    },

    // Validar múltiples credenciales
    async validateCredentialsBatch(credentialIds: number[]): Promise<{ [key: number]: boolean }> {
        const promises = credentialIds.map(async (id) => {
            try {
                const result = await this.validateCredential(id);
                return { id, isValid: result.isValid };
            } catch (error) {
                return { id, isValid: false };
            }
        });

        const results = await Promise.allSettled(promises);

        return results.reduce((acc, result) => {
            if (result.status === 'fulfilled') {
                acc[result.value.id] = result.value.isValid;
            }
            return acc;
        }, {} as { [key: number]: boolean });
    }
};

// Hook personalizado para usar el API service con estado
export function useApiService() {
    return {
        apiService,
        apiBaseUrl: API_BASE_URL,
    };
}

export default apiService;