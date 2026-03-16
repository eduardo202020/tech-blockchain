# 🏗️ Blockchain UNI - Sistema de Credenciales Verificables

Sistema completo de credenciales verificables desarrollado en blockchain, implementado con Docker para despliegue local y producción.

## 📁 Estructura del Proyecto

```
blockchain-uni/
├── smart-contracts/          # 📜 Contratos inteligentes (Hardhat)
│   ├── contracts/           # Contratos Solidity
│   ├── scripts/             # Scripts de deployment
│   ├── deployments/         # Info de contratos desplegados  
│   └── package.json         # Dependencias Hardhat + OpenZeppelin
├── backend/                 # 🔧 API REST (FastAPI + PostgreSQL)
│   ├── main.py             # Aplicación FastAPI principal
│   ├── database.py         # Modelos PostgreSQL + SQLAlchemy
│   ├── requirements.txt    # Dependencias Python
│   └── Dockerfile          # Container backend
├── frontend/               # 🎨 Frontend (Next.js + Wagmi)
│   ├── src/               # Código fuente React/Next.js
│   ├── public/            # Assets estáticos + datos investigadores
│   ├── package.json       # Dependencias Frontend
│   └── Dockerfile         # Container frontend
├── nginx/                 # 🔗 Reverse Proxy
│   ├── conf/             # Configuración Nginx
│   └── Dockerfile        # Container nginx
├── informe/              # 📋 Documentación LaTeX
├── docker-compose.yml    # 🐳 Orquestación completa (producción)
├── docker-compose.dev.yml # 🛠️ Configuración desarrollo
├── dev.sh               # 🛠️ Scripts desarrollo Docker
├── prod.sh              # 🚀 Scripts producción Docker
├── DOCKER.md            # 📖 Guía completa Docker
├── DEPLOYMENT_GUIDE.md  # 📖 Guía completa de despliegue
├── SERVERS_GUIDE.md     # 🌐 Opciones de servidores
└── README.md            # Esta documentación
```

## 🌊 Flujo de la Arquitectura

```
👤 Usuario → 🎨 Frontend Next.js → 🔧 Backend FastAPI → 📊 PostgreSQL
                 ↕️                     ↕️                ↕️
               💼 Wallet MetaMask → 📜 Smart Contract → 🔗 Blockchain
                                      ↕️
                                  🗄️ Cache Redis
```

**Flujo de datos:**
1. **Lectura**: Frontend → Backend API → PostgreSQL Cache → Blockchain (si necesario)
2. **Transacciones**: Frontend → Wallet → Smart Contract directo  
3. **Validación**: Backend con cache inteligente y sincronización automática

## 🚀 Quick Start - Opciones de Instalación

### 🐳 Docker (Recomendado)

```bash
# Desarrollo con Docker - Un comando
git clone https://github.com/TechLab-OTI/tecnologia-blockchain.git
cd tecnologia-blockchain/blockchain-uni
cp .env.example .env.dev
./dev.sh start

# URLs disponibles:
# Frontend: http://localhost:3000  
# API: http://localhost:8000
# Docs: http://localhost:8000/docs
```

### 📖 Instalación Manual

#### 1️⃣ Preparación del entorno

```bash
# Verificar Node.js 18+ y Python 3.8+ instalados
node --version
python3 --version
```

#### 2️⃣ Configurar Smart Contracts

```bash
cd smart-contracts
npm install
cp .env.example .env.local

# Compilar y desplegar en Tenderly
npm run compile
npm run deploy
```

#### 3️⃣ Configurar Backend

```bash
cd ../backend
# Crear entorno virtual (IMPORTANTE)
python3 -m venv venv
source venv/bin/activate  # Windows: venv\\Scripts\\activate
pip install -r requirements.txt
cp .env.example .env.local

# Ejecutar API
python main.py
```

#### 4️⃣ Configurar Frontend  

```bash
cd ../frontend
npm install
cp .env.example .env.local

# Ejecutar aplicación
npm run dev
```

### 5️⃣ Acceder a la aplicación

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000  
- **API Docs**: http://localhost:8000/docs

## ⚙️ Configuración de Red

### 🌐 Tenderly Virtual TestNet (Por defecto)

```env
NEXT_PUBLIC_RPC_URL=https://virtual.sepolia.eu.rpc.tenderly.co/f2a1df08-f808-4054-b224-26e38d834311
NEXT_PUBLIC_CHAIN_ID=99911155111
```

**Cuentas de prueba con fondos:**
- Account #0: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` (Deployer)
- Account #1: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`  
- Account #2: `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC`

### 🏠 Red Local (Alternativa)

```bash
# Terminal 1: Ejecutar nodo Hardhat
cd smart-contracts && npx hardhat node

# Terminal 2: Deploy local
npm run deploy:local

# Actualizar .env.local con red local
NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545
NEXT_PUBLIC_CHAIN_ID=31337
```

## 🐳 Docker - Despliegue con Contenedores

### 🛠️ Desarrollo con Docker

```bash
# Configurar entorno de desarrollo
cp .env.example .env.dev
./dev.sh start                    # Iniciar todos los servicios

# Comandos útiles de desarrollo
./dev.sh logs                     # Ver logs en tiempo real
./dev.sh logs backend             # Logs específicos del backend
./dev.sh shell backend            # Shell en contenedor backend
./dev.sh migrate                  # Ejecutar migraciones PostgreSQL
./dev.sh clean                    # Limpiar contenedores y volúmenes
```

### 🚀 Producción con Docker

```bash
# Configurar variables de producción
cp .env.example .env
nano .env                         # Editar passwords y secrets

# Despliegue completo en producción  
./prod.sh build                   # Construir imágenes optimizadas
./prod.sh start                   # Iniciar servicios de producción
./prod.sh backup                  # Backup automático PostgreSQL
./prod.sh status                  # Monitor de servicios
```

### 🏗️ Arquitectura Docker

La aplicación se ejecuta con 5 servicios containerizados:

| Servicio | Puerto | Función | Health Check |
|----------|--------|---------|-------------|
| `nginx` | 80, 443 | Reverse proxy, SSL, load balancer | ✅ |
| `frontend` | 3000 | Next.js con hot reload | ✅ |
| `backend` | 8000 | FastAPI + PostgreSQL integration | ✅ |
| `postgres` | 5432 | Base de datos con investigadores migrados | ✅ |
| `redis` | 6379 | Cache para optimización | ✅ |

**Ver documentación completa**: [DOCKER.md](./DOCKER.md)

## 🎓 RUTA DIRECTA - SERVIDOR UNIVERSITARIO

### 📋 **Despliegue directo con GitHub + Docker**

Si tienes acceso físico al servidor universitario y GitHub, esta es la **ruta más eficiente**:

#### **PASO 1: Verificaciones básicas en el servidor**
```bash
# Verificar Docker y Docker Compose
docker --version
docker compose version

# Si no están instalados:
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
newgrp docker
```

#### **PASO 2: Clonar proyecto desde GitHub**
```bash
# Clonar repositorio completo
git clone https://github.com/TechLab-OTI/tecnologia-blockchain.git
cd tecnologia-blockchain/blockchain-uni

# Verificar rama correcta
git checkout blockchain
git pull origin blockchain
```

#### **PASO 3: Configuración de entorno**
```bash
# Hacer scripts ejecutables
chmod +x dev.sh prod.sh

# Crear archivo de configuración de producción
cp .env.example .env

# Editar variables críticas para producción
nano .env
```

**Variables importantes en `.env`:**
```env
# Base de datos
POSTGRES_PASSWORD=password_super_seguro_universidad
POSTGRES_DB=credentials_db

# Entorno
ENVIRONMENT=production
NODE_ENV=production

# Dominio (IP del servidor o dominio)
DOMAIN=ip-del-servidor-uni.edu
# Si no tienen dominio, usar IP: DOMAIN=192.168.1.100

# Puertos (ajustar si hay conflictos)
FRONTEND_PORT=3000
BACKEND_PORT=8000
```

#### **PASO 4: Despliegue en servidor (comandos exactos)**

```bash
# Migrar datos existentes (17 investigadores)
./dev.sh migrate

# Construcción de imágenes para producción
./prod.sh build

# Iniciar servicios de producción
./prod.sh start

# Verificar que todo funciona
./prod.sh status
```

#### **PASO 5: Verificación final**
```bash
# Ver logs en tiempo real (si hay problemas)
./prod.sh logs

# Probar URLs
curl http://localhost/
curl http://localhost/api/health
curl http://localhost/api/investigadores

# Ver investigadores migrados
./prod.sh shell backend bash
```

#### **⚡ COMANDO RÁPIDO TODO EN UNO:**
```bash
# Copiar y pegar esto en el servidor:
git clone https://github.com/TechLab-OTI/tecnologia-blockchain.git && \
cd tecnologia-blockchain/blockchain-uni && \
git checkout blockchain && \
chmod +x *.sh && \
cp .env.example .env && \
./dev.sh migrate && \
./prod.sh build && \
./prod.sh start && \
./prod.sh status
```

#### **🌐 URLs finales en servidor universitario:**
- **Frontend:** `http://ip-del-servidor/` 
- **Backend API:** `http://ip-del-servidor/api/`
- **Documentación:** `http://ip-del-servidor/api/docs`

#### **🔧 Comandos útiles para el servidor:**
```bash
# Estado general
./prod.sh status

# Logs en tiempo real  
./prod.sh logs frontend
./prod.sh logs backend

# Abrir shell para debugging
./prod.sh shell backend bash
./prod.sh shell postgres bash

# Reiniciar si hay cambios
git pull origin blockchain
./prod.sh build --no-cache
./prod.sh restart

# Backup de datos
./prod.sh backup
```

**⏱️ Tiempo estimado: 5-10 minutos para tener la DApp funcionando**

## 🔍 Verificación del Sistema

### ✅ Health Check Completo

```bash
# 1. Verificar Smart Contract está desplegado
ls smart-contracts/deployments/VerifiableCredentials.json

# 2. Verificar Backend está healthy
curl http://localhost:8000/health

# 3. Verificar Frontend carga
curl http://localhost:3000

# 4. Verificar estadísticas del contrato
curl http://localhost:8000/contract/stats
```

### 📊 Estado esperado:

```json
{
  "api": "healthy",
  "blockchain": "connected", 
  "contract": "loaded",
  "database": "connected",
  "investigadores": 17
}
```

## 🎯 Funcionalidades del Sistema

### 👤 Para Usuarios Finales
- 🔍 **Verificar credenciales** sin conectar wallet
- 📋 **Ver mis credenciales** (requiere wallet)
- 🎫 **Detalles de credencial** individual
- 📊 **Dashboard** con estadísticas

### 👨‍💼 Para Administradores/Emisores  
- ➕ **Emitir credenciales** nuevas
- 🚫 **Revocar credenciales** existentes
- 👥 **Gestionar emisores** autorizados
- 📈 **Estadísticas** del sistema

### 🔧 APIs Disponibles
- `GET /health` - Estado del sistema
- `GET /investigadores` - Lista completa de investigadores
- `GET /investigadores/{id}` - Investigador específico
- `GET /contract/stats` - Estadísticas del contrato
- `GET /credentials/{id}` - Obtener credencial
- `POST /credentials/validate/{id}` - Validar credencial

## 🌐 Opciones de Despliegue

### 🎓 **Servidor Universitario (Recomendado)**
- ✅ **Acceso directo con GitHub**
- ✅ **Docker pre-configurado**
- ✅ **Migración automática de datos**
- ⏱️ **5-10 minutos de setup**

### 🌍 **Servidores Cloud**
- **DigitalOcean**: $6/mes, Docker pre-instalado
- **Hetzner**: €4.15/mes, mejor precio/rendimiento
- **AWS Lightsail**: $5/mes, integración AWS
- **Oracle Cloud**: Gratis, tier siempre gratis

Ver guías detalladas:
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) - Guía completa paso a paso
- [SERVERS_GUIDE.md](./SERVERS_GUIDE.md) - Comparativa de servidores

## 🚨 Troubleshooting

### ❌ "Backend no conecta con blockchain"
```bash
# Verificar configuración de red
cat backend/.env | grep RPC_URL

# Revisar logs del backend
./dev.sh logs backend
```

### ❌ "Frontend no carga"
```bash
# Verificar puerto correcto
docker ps | grep frontend

# Revisar logs del frontend
./dev.sh logs frontend

# Verificar Next.js config
cat frontend/package.json | grep "dev"
```

### ❌ "Base de datos vacía"
```bash
# Ejecutar migración manual
./dev.sh migrate

# Verificar datos en PostgreSQL
./dev.sh shell postgres bash
psql -U postgres -d credentials_db_dev -c "SELECT COUNT(*) FROM investigadores;"
```

### ❌ "Docker build failed"
```bash
# Limpiar cache Docker
./dev.sh clean
docker system prune -f

# Rebuild sin cache
./dev.sh build --no-cache
```

## 📚 Documentación Adicional

- [DOCKER.md](./DOCKER.md) - Guía completa de Docker
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) - Guía de migración completa  
- [SERVERS_GUIDE.md](./SERVERS_GUIDE.md) - Opciones de servidores y precios

---

## 🤝 Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

---

**🚀 ¡Tu DApp de Credenciales Verificables está lista para producción con Docker! 🎓**