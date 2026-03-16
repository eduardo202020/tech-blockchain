# Frontend - Credenciales Verificables

Aplicación Next.js con TypeScript que proporciona la interfaz de usuario para el sistema de credenciales verificables.

## 🏗️ Arquitectura Separada

Esta aplicación ahora es parte de una arquitectura de 3 capas:
- **Frontend** (este directorio): Interfaz de usuario en Next.js
- **Backend** (../backend): API REST con FastAPI 
- **Smart Contracts** (../smart-contracts): Contratos en Hardhat

## 🌊 Flujo de Datos

```
Frontend (UI) → Backend API → Smart Contract → Blockchain
     ↑                                              ↓
     ← → Wagmi (para transacciones directas) ← ← ← ←
```

1. **Lectura de datos**: Frontend → Backend API → Smart Contract
2. **Transacciones**: Frontend → Wagmi → Smart Contract directo
3. **Estado**: Backend API proporciona datos en tiempo real

## 🚀 Instalación y Setup

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
```bash
cp .env.example .env.local
```

Configurar en `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_RPC_URL=https://virtual.sepolia.eu.rpc.tenderly.co/f2a1df08-f808-4054-b224-26e38d834311
NEXT_PUBLIC_CHAIN_ID=99911155111
```

### 3. Asegurar que el backend esté corriendo
El frontend requiere que el backend API esté ejecutándose en puerto 8000.

```bash
cd ../backend
python main.py
```

### 4. Ejecutar frontend
```bash
npm run dev
```

La aplicación estará en: http://localhost:3001

## 📡 Conexión con Backend

El frontend se conecta al backend API para:
- Obtener datos de credenciales sin necesidad de conectar wallet
- Consultar estadísticas del contrato  
- Validar credenciales
- Listar emisores

```typescript
import { apiService } from '@/services/api-service';

// Obtener credenciales de un usuario
const credentials = await apiService.getUserCredentialsWithDetails(userAddress);

// Validar credencial
const isValid = await apiService.validateCredential(credentialId);
```

## 🔗 Integración Blockchain Dual

### Backend API para Datos (Lectura)
- Datos rápidos sin conectar wallet
- Agregación de información
- Cache y optimización
- Disponible para usuarios no conectados

### Wagmi para Transacciones (Escritura)
- Conectar wallets (MetaMask, WalletConnect)
- Firmar transacciones
- Emitir credenciales
- Operaciones que requieren firma

## 📱 Páginas Principales

### `/` - Dashboard Principal
- Resumen de estadísticas del contrato
- Estado del sistema (API + blockchain)
- Enlaces rápidos a secciones principales

### `/credenciales/[id]` - Ver Credencial
- Detalles completos de una credencial
- Estado de validez en tiempo real
- Información del emisor y receptor

### `/mis-credenciales` - Credenciales del Usuario
- Lista de credenciales del usuario conectado
- Requiere wallet conectado
- Filtros y estados de credenciales

### `/admin/credenciales` - Administración
- Emitir nuevas credenciales
- Solo para emisores autorizados
- Formulario de emisión completo

### `/verificar` - Verificar Credencial
- Verificación pública de credenciales
- Por ID de credencial
- **No requiere wallet conectado**

## 🎨 Arquitectura de Componentes

### Servicios (`/src/services/`)
- `api-service.ts` - Cliente para backend REST API
- `credential-service.ts` - Lógica específica de credenciales

### Hooks Personalizados (`/src/hooks/`)
- `useCredentialContract.ts` - Interacción directa con smart contract
- `useInvestigadores.ts` - Gestión de datos de investigadores

### Configuración (`/src/config/`)
- `wagmi.ts` - Configuración de wallets y chains
- `blockchain.ts` - Parámetros de red blockchain
- `contract.ts` - ABIs y direcciones de contratos

## 🌐 Variables de Entorno

| Variable | Descripción | Requerida |
|----------|-------------|-----------|
| `NEXT_PUBLIC_API_URL` | URL del backend API | ✅ |
| `NEXT_PUBLIC_RPC_URL` | URL RPC blockchain | ✅ |
| `NEXT_PUBLIC_CHAIN_ID` | Chain ID de la red | ✅ |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | Project ID WalletConnect | ⚪ |

## 🛠️ Scripts Disponibles

```bash
npm run dev        # Desarrollo con hot-reload
npm run build      # Build para producción  
npm run start      # Servir build de producción
npm run lint       # Linting con ESLint
```

## 🔄 Dependencias del Sistema

### Antes de iniciar el frontend:

1. **Backend API ejecutándose**:
   ```bash
   cd ../backend && python main.py
   ```

2. **Smart contract desplegado**:
   ```bash
   cd ../smart-contracts && npm run deploy
   ```

3. **Variables de entorno configuradas**:
   - `.env.local` con URLs correctas

## 🔍 Troubleshooting

### ❌ Error "API no disponible"
**Causa**: Backend no está ejecutándose o URL incorrecta
**Solución**:
```bash
# 1. Verificar backend
cd ../backend && python main.py

# 2. Verificar URL en .env.local
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### ❌ Error conexión wallet
**Causa**: Red incorrecta en MetaMask o RPC no válida
**Solución**:
1. Verificar red en MetaMask coincida con `NEXT_PUBLIC_CHAIN_ID`
2. Agregar red custom si es necesario
3. Verificar `NEXT_PUBLIC_RPC_URL` sea accesible

### ❌ Error cargando credenciales  
**Causa**: Backend no puede conectar con smart contract
**Solución**:
```bash
# 1. Verificar backend logs
cd ../backend && python main.py

# 2. Verificar deployment del contrato
cd ../smart-contracts && ls deployments/

# 3. Verificar salud del sistema
curl http://localhost:8000/health
```

## 🚀 Deploy en Producción

### Vercel (Recomendado)

1. **Conectar repositorio** a Vercel (solo carpeta frontend)
2. **Configurar build settings**:
   - Build Command: `npm run build`
   - Output Directory: `.next`
   - Root Directory: `frontend`

3. **Variables de entorno en Vercel**:
   ```env
   NEXT_PUBLIC_API_URL=https://tu-backend-api.railway.app
   NEXT_PUBLIC_RPC_URL=https://tu-rpc-production
   NEXT_PUBLIC_CHAIN_ID=1  # o tu chain ID de producción
   ```

### Requisitos para deploy:
- ✅ Backend desplegado y accesible
- ✅ Smart contract en red de producción
- ✅ URLs de producción configuradas

## 📋 Próximos Pasos

1. **Completar integración con backend**: Todas las páginas usando api-service
2. **Mejorar UX**: Loading states, error boundaries, optimistic updates
3. **Añadir funcionalidades**: Búsqueda, filtros, paginación
4. **Tests**: Unitarios e integración
5. **Monitoring**: Error tracking, analytics

---

## 🔗 Enlaces Relacionados

- [Backend README](../backend/README.md)
- [Smart Contracts README](../smart-contracts/README.md)  
- [Documentación del Proyecto](../README.md)
