# Backend API - Credenciales Verificables

API REST construida con FastAPI que actúa como intermediario entre el frontend y la blockchain, con base de datos PostgreSQL para cache, analytics y funcionalidades avanzadas.

## 🏗️ Arquitectura

```
├── Frontend (Next.js) 
│   ├── Consultas → Backend API
│   └── Transacciones → Blockchain directo (Wagmi)
│
├── Backend API (FastAPI + PostgreSQL)
│   ├── Cache de datos blockchain
│   ├── Búsquedas avanzadas
│   ├── Analytics y logs
│   └── Sincronización automática
│
└── Blockchain (Tenderly TestNet)
    └── Smart Contracts (Hardhat)
```

## 🗂️ Estructura de Archivos

```
backend/
├── main.py                # Aplicación FastAPI principal
├── database.py            # Modelos SQLAlchemy y configuración DB
├── database_service.py    # Servicios de sincronización y cache
├── requirements.txt       # Dependencias Python
├── setup-postgres.sh      # Script de configuración PostgreSQL
├── .env.example          # Variables de entorno de ejemplo
└── README.md             # Esta documentación
```

## 🚀 Instalación Rápida

### Opción 1: Configuración Automática

```bash
# 1. Configurar PostgreSQL (automático)
./setup-postgres.sh --docker  # Usar Docker
# o
./setup-postgres.sh --install  # Instalar localmente

# 2. Instalar dependencias Python
pip install -r requirements.txt

# 3. Ejecutar servidor
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Opción 2: Configuración Manual

1. **Instalar PostgreSQL**
   ```bash
   # Ubuntu/Debian
   sudo apt-get install postgresql postgresql-contrib
   
   # macOS
   brew install postgresql
   brew services start postgresql
   
   # Docker
   docker run -d --name postgres-credentials \
     -e POSTGRES_DB=credentials_db \
     -e POSTGRES_USER=postgres \
     -e POSTGRES_PASSWORD=postgres \
     -p 5432:5432 postgres:15
   ```

2. **Crear base de datos**
   ```bash
   createdb -U postgres credentials_db
   ```

3. **Configurar variables de entorno**
   ```bash
   cp .env.example .env
   # Editar .env con tus configuraciones
   ```

4. **Instalar dependencias**
   ```bash
   pip install -r requirements.txt
   ```

5. **Ejecutar aplicación**
   ```bash
   uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

## 💾 Base de Datos PostgreSQL

### Tablas Principales

- **`credentials`**: Cache de credenciales del blockchain + metadata
- **`issuers`**: Cache de emisores + estadísticas
- **`validation_logs`**: Registro de validaciones de credenciales
- **`search_logs`**: Registro de búsquedas realizadas

### Sincronización con Blockchain

El backend mantiene automáticamente sincronizada la base de datos con el blockchain:

- **Sincronización inicial**: Al arrancar la aplicación
- **Cache inteligente**: Consultas DB primero, blockchain si es necesario
- **Sincronización manual**: Endpoint `/sync/credentials`

## 📡 API Endpoints

### Salud y Estado
- `GET /health` - Estado completo (API, DB, Blockchain)
- `GET /` - Información básica de la API

### Blockchain (originales)
- `GET /contract/info` - Información del contrato
- `GET /contract/stats` - Estadísticas del contrato
- `GET /credentials/{id}` - Credencial desde blockchain
- `GET /credentials` - Todas las credenciales (IDs)
- `GET /issuers` - Todos los emisores
- `POST /credentials/validate/{id}` - Validar credencial

### PostgreSQL (nuevos)
- `GET /sync/credentials` - Sincronizar con blockchain
- `POST /credentials/search` - Búsqueda avanzada
- `GET /analytics` - Dashboard de analytics
- `GET /credentials/db/{id}` - Credencial desde DB (con cache)

### Ejemplo de Búsqueda Avanzada

```bash
curl -X POST "http://localhost:8000/credentials/search" \
  -H "Content-Type: application/json" \
  -d '{
    "search_query": "diploma",
    "credential_type": "academic",
    "is_revoked": false,
    "limit": 10
  }'
```

## 🔧 Variables de Entorno

Crea un archivo `.env` basado en `.env.example`:

```env
# Blockchain
NEXT_PUBLIC_RPC_URL=https://virtual.sepolia.eu.rpc.tenderly.co/...
NEXT_PUBLIC_CHAIN_ID=99911155111
DEPLOYER_PRIVATE_KEY=tu_clave_privada

# PostgreSQL
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/credentials_db
DB_HOST=localhost
DB_PORT=5432
DB_NAME=credentials_db
DB_USER=postgres  
DB_PASSWORD=postgres

# API
API_PORT=8000
ENVIRONMENT=development
```

## 🧪 Testing

### Verificar Conexiones
```bash
# Salud completa
curl http://localhost:8000/health

# Solo PostgreSQL
curl http://localhost:8000/analytics

# Solo Blockchain  
curl http://localhost:8000/contract/stats
```

### Probar Sincronización
```bash
# Sincronizar datos
curl -X GET http://localhost:8000/sync/credentials

# Buscar credenciales
curl -X POST http://localhost:8000/credentials/search \
  -H "Content-Type: application/json" \
  -d '{"limit": 5}'
```

## 📊 Analytics y Logs

El backend registra automáticamente:

- **Validaciones**: IP, user-agent, resultado
- **Búsquedas**: Queries, resultados, estadísticas
- **Sincronización**: Estado, errores, timestamps

Accede a analytics en: `GET /analytics`

## 🔄 Flujo de Datos

1. **Cliente** hace petición al Backend
2. **Backend** consulta cache en PostgreSQL
3. Si no está en cache, consulta **Blockchain**
4. Guarda resultado en **PostgreSQL**
5. Retorna datos al **Cliente**
6. Registra logs de actividad

## 🛠️ Desarrollo

### Agregar Nueva Tabla
1. Modificar `database.py`
2. Crear migración con Alembic
3. Ejecutar migración

### Debugging
```bash
# Logs detallados
LOG_LEVEL=DEBUG uvicorn main:app --reload

# Solo PostgreSQL
psql -U postgres -d credentials_db

# Ver logs de contenedor Docker
docker logs postgres-credentials
```

## 🚨 Troubleshooting

### PostgreSQL no conecta
```bash
# Verificar servicio
systemctl status postgresql

# Verificar puerto
ss -tlnp | grep 5432

# Verificar Docker
docker ps | grep postgres
```

### Error de sincronización
```bash
# Verificar contrato desplegado
ls ../smart-contracts/deployments/

# Verificar RPC
curl -X POST "YOUR_RPC_URL" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'
```

### Error de migraciones
```bash
# Recrear tablas
python -c "from database import create_tables; create_tables()"
```

## 🔗 Integración con otras capas

- **Frontend**: Consume API via `api-service.ts`
- **Smart Contracts**: Lee deployment desde `../smart-contracts/deployments/`
- **Blockchain**: Conecta via Web3.py a Tenderly TestNet

## 📈 Performance

- **Cache PostgreSQL**: ~10-50ms vs ~200-1000ms blockchain
- **Búsquedas avanzadas**: Solo posible con PostgreSQL
- **Logs centralizados**: Analytics y debugging
- **Escalabilidad**: Read replicas, indexación, particionado

## 🔐 Seguridad

- Validación de inputs con Pydantic
- Rate limiting (configurar en producción)
- CORS configurado para dominios específicos
- Logs de auditoría completos
- Variables de entorno para credentials

API REST construida con FastAPI para servir como intermediario entre el frontend y los smart contracts de blockchain.

## 🏗️ Estructura

```
backend/
├── main.py              # Aplicación principal FastAPI
├── config.py            # Configuración (vacío por ahora)
├── requirements.txt     # Dependencias Python
├── .env.example        # Ejemplo de configuración
└── README.md           # Esta documentación
```

## 🚀 Instalación

### 1. Crear entorno virtual (recomendado)
```bash
python -m venv venv
source venv/bin/activate  # En Windows: venv\\Scripts\\activate
```

### 2. Instalar dependencias
```bash
pip install -r requirements.txt
```

### 3. Configurar variables de entorno
```bash
cp .env.example .env.local
```

Configura las variables en `.env.local` según tu setup.

## ▶️ Ejecutar el servidor

### Desarrollo (con auto-reload)
```bash
python main.py
```

### Producción
```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

El API estará disponible en: http://localhost:8000

## 📖 Documentación de la API

FastAPI genera automáticamente documentación interactiva:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## 🛠️ Endpoints Principales

### Estado del Sistema
- `GET /` - Información básica del API
- `GET /health` - Estado de salud (blockchain, contrato)
- `GET /contract/info` - Información del contrato desplegado

### Credenciales
- `GET /credentials` - Listar todas las credenciales
- `GET /credentials/{id}` - Obtener credencial específica
- `GET /credentials/recipient/{address}` - Credenciales de un usuario
- `POST /credentials/validate/{id}` - Validar credencial

### Emisores
- `GET /issuers` - Listar todos los emisores

### Estadísticas
- `GET /contract/stats` - Estadísticas del contrato

## 🔗 Dependencias del Sistema

Este backend requiere:

1. **Smart Contracts desplegado**: Debe existir `../smart-contracts/deployments/VerifiableCredentials.json`
2. **Red blockchain activa**: Conexión a Tenderly o red local
3. **Variables de entorno configuradas**

## 🌐 Configuración de Red

### Tenderly (Por defecto)
```env
NEXT_PUBLIC_RPC_URL=https://virtual.sepolia.eu.rpc.tenderly.co/...
NEXT_PUBLIC_CHAIN_ID=99911155111
```

### Red Local (Hardhat/Ganache)
```env
NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545
NEXT_PUBLIC_CHAIN_ID=31337
```

## 🔍 Monitoreo

### Verificar estado
```bash
curl http://localhost:8000/health
```

### Verificar estadísticas
```bash
curl http://localhost:8000/contract/stats
```

## 🚦 CORS

El API está configurado para aceptar requests desde:
- `http://localhost:3001` (Frontend desarrollo)
- `http://localhost:3000` (Alt frontend port)
- `https://*.vercel.app` (Vercel deployments)

Para producción, restringir estos origins en la configuración CORS.

## 🔄 Flujo de Trabajo

1. **Iniciar smart-contracts**: Desplegar contrato en blockchain
2. **Iniciar backend**: Conecta automáticamente al contrato
3. **Iniciar frontend**: Apunta al backend para datos

## 🐛 Troubleshooting

### Error "Contrato no disponible"
- Verificar que el contrato esté desplegado
- Verificar archivo `../smart-contracts/deployments/VerifiableCredentials.json`
- Verificar conexión a la red blockchain

### Error de conexión blockchain
- Verificar `NEXT_PUBLIC_RPC_URL`
- Verificar que la red esté activa
- Para Tenderly, verificar que la URL sea correcta

### Error CORS
- Verificar origin del frontend
- Actualizar configuración CORS en `main.py`