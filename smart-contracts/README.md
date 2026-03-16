# Smart Contracts - Credenciales Verificables

Este directorio contiene los contratos inteligentes para el sistema de credenciales verificables.

## 🏗️ Estructura

```
smart-contracts/
├── contracts/
│   └── VerifiableCredentials.sol    # Contrato principal
├── scripts/
│   └── deploy.js                    # Script de despliegue
├── deployments/                     # Info de contratos desplegados
├── artifacts/                       # Artifacts generados por Hardhat
├── cache/                          # Cache de Hardhat
├── hardhat.config.js               # Configuración de Hardhat
└── package.json                    # Dependencias
```

## 🚀 Instalación

```bash
npm install
```

## ⚙️ Configuración

1. Copia el archivo de ejemplo:
```bash
cp .env.example .env.local
```

2. Configura las variables según tu red:
   - `NEXT_PUBLIC_RPC_URL`: URL de tu red (Tenderly por defecto)
   - `NEXT_PUBLIC_CHAIN_ID`: Chain ID de tu red
   - `DEPLOYER_PRIVATE_KEY`: Private key para el deployment

## 🔨 Comandos

### Compilar contratos
```bash
npm run compile
```

### Desplegar en Tenderly
```bash
npm run deploy
```

### Desplegar en red local
```bash
npm run deploy:local
```

### Limpiar artifacts
```bash
npm run clean
```

## 📋 Contrato Principal: VerifiableCredentials

### Funcionalidades:

1. **Gestión de Emisores:**
   - `authorizeIssuer()`: Autorizar nuevos emisores
   - `revokeIssuer()`: Revocar autorización de emisores

2. **Emisión de Credenciales:**
   - `issueCredential()`: Emitir nueva credencial
   - `revokeCredential()`: Revocar credencial existente

3. **Consultas:**
   - `getCredential()`: Obtener datos de una credencial
   - `getCredentialsByRecipient()`: Credenciales de un usuario
   - `isValidCredential()`: Verificar validez
   - `getStats()`: Estadísticas del sistema

### Eventos:
- `CredentialIssued`: Nueva credencial emitida
- `CredentialRevoked`: Credencial revocada
- `IssuerAuthorized`: Nuevo emisor autorizado

## 🌐 Redes Configuradas

### Tenderly Virtual TestNet
- Chain ID: 99911155111
- Cuentas de prueba con fondos incluidas
- URL: https://virtual.sepolia.eu.rpc.tenderly.co/...

### Localhost (Desarrollo)
- Chain ID: 31337
- URL: http://127.0.0.1:8545

## 📄 Deployment

Después del deployment, se guarda la información en `deployments/VerifiableCredentials.json`:

```json
{
  "contractAddress": "0x...",
  "deployerAddress": "0x...",
  "network": "tenderly",
  "timestamp": "2026-03-07T...",
  "abi": [...]
}
```

Esta información es necesaria para que el frontend y backend puedan interactuar con el contrato.