# Informe del sistema Blockchain UNI

Documento extenso que describe la aplicacion de credenciales verificables, su arquitectura, componentes y operaciones en desarrollo y produccion.

## Resumen ejecutivo
- Sistema de credenciales verificables sobre blockchain con stack Next.js + FastAPI + PostgreSQL + Redis + Nginx.
- Contrato VerifiableCredentials (Hardhat) gestiona emisores, emision, revocacion y consultas on-chain.
- Backend expone API REST, sincroniza blockchain a PostgreSQL y aporta analytics, cache y busquedas avanzadas.
- Frontend Next.js consume la API y permite operaciones directas con wallet via Wagmi.
- Orquestacion completa con Docker Compose para desarrollo y produccion; scripts `dev.sh` y `prod.sh` automatizan tareas.

## Estructura del repositorio
- backend/ : API FastAPI, modelos SQLAlchemy, servicios de sincronizacion, scripts de DB.
- frontend/ : Next.js + TypeScript, servicios de API, hooks Wagmi, paginas de usuario y admin.
- smart-contracts/ : Hardhat, contrato VerifiableCredentials.sol, scripts de deploy y artifacts.
- nginx/ : Dockerfile y configuracion de proxy inverso.
- backups/ : carpeta para respaldos (actualmente vacia).
- docker-compose.yml : orquestacion de produccion.
- docker-compose.dev.yml : orquestacion de desarrollo con hot reload.
- dev.sh / prod.sh : helpers para Docker en dev/prod.
- run.sh : arranque manual sin Docker para entorno local ya configurado.
- Documentacion de apoyo: README.md, DOCKER.md, DEPLOYMENT_GUIDE.md, SERVERS_GUIDE.md, README_DESDE_CERO.md.

## Arquitectura funcional
```
Usuario → Frontend Next.js (Wagmi para transacciones) → Backend FastAPI → PostgreSQL / Redis →
Blockchain (VerifiableCredentials)
```
- Lecturas: Frontend → Backend → DB cache → Blockchain cuando falta cache.
- Escrituras: Frontend → Wallet (Wagmi) → Smart contract directamente.
- Sincronizacion: Backend mantiene cache y analytics en PostgreSQL.

## Componentes principales

### Smart contracts (smart-contracts/)
- Contrato: VerifiableCredentials.sol.
- Funciones clave: authorizeIssuer, revokeIssuer, issueCredential, revokeCredential, getCredential, getCredentialsByRecipient, isValidCredential, getStats.
- Eventos: CredentialIssued, CredentialRevoked, IssuerAuthorized.
- Redes soportadas: Tenderly Virtual TestNet (chain 99911155111) y red local Hardhat (31337).
- Comandos utiles: `npm run compile`, `npm run deploy`, `npm run deploy:local`, `npm run clean`.
- Deployment almacenado en deployments/VerifiableCredentials.json (direccion, red, abi). Obligatorio para backend y frontend.

### Backend (backend/)
- FastAPI + Uvicorn. Ficheros clave: main.py (app), database.py (modelos y conexion), database_service.py (cache/sync), migrate_investigadores.py, setup-postgres.sh.
- Caracteristicas: cache inteligente, sincronizacion inicial y manual, busqueda avanzada, analytics y logs, endpoints de salud.
- Endpoints destacados: /health, /contract/info, /contract/stats, /credentials (on-chain y cache), /credentials/search (busqueda), /sync/credentials (sync manual), /analytics.
- Base de datos: PostgreSQL (credentials_db), tablas para credentials, issuers, validation_logs, search_logs.
- Integraciones: lee deployments/artifacts del contrato, usa Redis como cache opcional.
- Variables de entorno habituales: DATABASE_URL, DB_HOST/PORT/NAME/USER/PASSWORD, REDIS_URL, BLOCKCHAIN_RPC_URL, BLOCKCHAIN_CHAIN_ID, API_PORT, ENVIRONMENT.

### Frontend (frontend/)
- Next.js + TypeScript. Servicios: api-service.ts (cliente REST), credential-service.ts; hooks: useCredentialContract, useInvestigadores; config: wagmi.ts, blockchain.ts, contract.ts.
- Paginas principales: dashboard /, ver credencial /credenciales/[id], mis credenciales /mis-credenciales, admin /admin/credenciales, verificacion publica /verificar.
- Conecta con backend para datos sin wallet y usa Wagmi para transacciones firmadas.
- Variables de entorno: NEXT_PUBLIC_API_URL, NEXT_PUBLIC_RPC_URL, NEXT_PUBLIC_CHAIN_ID, NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID (opcional).
- Scripts NPM: dev, build, start, lint.

### Datos y backups
- PostgreSQL guarda cache de blockchain y analytics; Redis como cache de consulta.
- Carpeta backups/ se usa para respaldos generados por scripts (vacía por defecto).
- Respaldos generados por dev.sh/prod.sh se almacenan como backup_YYYYMMDD_HHMMSS.sql.gz.

## Orquestacion Docker

### Servicios (docker-compose.yml)
- postgres (5432): base de datos, init SQL opcional, healthcheck pg_isready.
- redis (6379): cache, appendonly, healthcheck redis-cli ping.
- backend (8000): FastAPI, monta codigo backend y artifacts del contrato; healthcheck /health.
- frontend (3000): Next.js, API apuntando a backend interno; healthcheck wget /.
- nginx (80/443): reverse proxy y SSL; healthcheck nginx -t.
- Volumenes: postgres_data, redis_data, backend_logs, frontend_logs, nginx_logs.
- Red interna: dapp-network (bridge 172.20.0.0/16).

### Desarrollo (docker-compose.dev.yml)
- Servicios equivalentes con hot reload (uvicorn --reload, npm run dev).
- Volumenes mapeados en modo lectura/escritura para edicion en vivo.
- Ports: backend 8000, frontend 3000, postgres 5432, redis 6379.

## Scripts operativos

### dev.sh (desarrollo)
- Usa .env.dev y docker-compose.dev.yml.
- Comandos: start/stop/restart, build, logs [service], shell [service] [cmd], clean (down + prune opcional), migrate (python migrate_investigadores.py), backup (pg_dump credentials_db_dev), export (paquete completo + backup + MIGRATION_GUIDE), test (pytest), status (ps + tamano DB).
- Endpoints dev: frontend http://localhost:3000, backend http://localhost:8000, docs http://localhost:8000/docs.

### prod.sh (produccion)
- Usa .env y docker-compose.yml, verifica variables seguras.
- Comandos: deploy (pull+build+backup+up), start/stop/restart [svc], update (backup+pull+build+recreate), backup (pg_dump credentials_db), restore <file>, logs [svc], monitor (ps + stats + health), scale svc=n, ssl (certificados autofirmados o existentes), cleanup (logs, backups >30 dias, docker prune), health, help.
- Muestra endpoints segun HTTP_PORT/PUBLIC_HOST.

### run.sh (arranque local sin Docker)
- Requiere setup previo: smart-contracts/package.json, backend/venv, frontend/package.json.
- Despliega contrato si falta deployments/VerifiableCredentials.json (npm run deploy).
- Verifica PostgreSQL (docker o local); si no esta, intenta backend/setup-postgres.sh.
- Arranca backend (uvicorn --reload) y frontend (npm run dev) en background, registra PIDs, muestra URLs y logs.

### Otros scripts
- setup.sh (no detallado aqui) para provision inicial.
- setup-postgres.sh en backend para instalar/configurar DB local o docker.
- migrate_investigadores.py para cargar datos iniciales en PostgreSQL.

## Operacion por entorno

### Flujo sugerido en desarrollo (Docker)
1) Copiar .env.example a .env.dev y ajustar RPC/ports.
2) `./dev.sh start` para levantar stack con hot reload.
3) `./dev.sh migrate` si se requieren datos iniciales.
4) `./dev.sh logs` o `./dev.sh logs backend` para depurar.
5) `./dev.sh backup` antes de limpiar o cambios mayores.

### Flujo sugerido en produccion (Docker)
1) Copiar .env.example a .env y definir passwords/keys seguras, DOMAIN/PUBLIC_HOST y puertos.
2) Opcional `./prod.sh ssl` para cargar o generar certificados.
3) `./prod.sh deploy` (pull+build+backup+up) o `./prod.sh start` si ya esta construido.
4) `./prod.sh health` y `./prod.sh monitor` para validar estado; revisar logs por servicio.
5) Respaldar de forma periodica con `./prod.sh backup` (mantiene ultimos 10).

### Ejecucion manual sin Docker
- Requiere venv en backend y dependencias npm en frontend.
- Lanzar `./run.sh` desde la raiz; arranca backend en 8000 y frontend en 3001, usa deploy automatico del contrato si falta.

## Seguridad y configuracion
- Cambiar credenciales por defecto en .env/.env.dev: POSTGRES_PASSWORD, JWT_SECRET_KEY, API_SECRET_KEY, DEPLOYER_PRIVATE_KEY.
- Limitar CORS en backend segun origenes permitidos; revisar configuracion actual si se despliega en publico.
- Proteger certificados reales en nginx/ssl (prod.sh ssl permite cargar existentes).
- Evitar mantener private keys en repositorio; usar variables de entorno seguras.

## Observabilidad y salud
- Health checks de compose monitorean postgres, redis, backend (/health), frontend (wget /), nginx (nginx -t).
- Logs: `./dev.sh logs` o `./prod.sh logs [svc]`; contenedores almacenan logs en volumenes backend_logs/frontend_logs/nginx_logs.
- Estadisticas rapidas: `./prod.sh monitor` (ps + docker stats), `./dev.sh status` (ps + tamaño DB dev).

## Backups y restauracion
- Desarrollo: `./dev.sh backup` genera backup_.sql.gz en backups/.
- Produccion: `./prod.sh backup` genera credentials_db_backup_*.sql.gz y conserva los 10 mas recientes.
- Restaurar: `./prod.sh restore <archivo>` (confirma antes de sobrescribir); para dev usar psql/pg_restore segun necesidad.

## Migracion y exportacion
- `./dev.sh export` empaqueta codigo (compose, env de ejemplo, Dockerfiles, backend/frontend/nginx) mas backup de DB y guia MIGRATION_GUIDE.md en un tar.gz listo para mover a otro host.

## URLs tipicas
- Desarrollo: frontend http://localhost:3000, backend http://localhost:8000, docs http://localhost:8000/docs.
- Produccion (ejemplo): http://host/ para frontend, http://host/api para API, http://host/docs para docs; puertos ajustables via HTTP_PORT/HTTPS_PORT/FRONTEND_PORT/BACKEND_PORT.

## Estado actual de backups
- La carpeta backups/ no contiene archivos en este momento; generar uno via dev.sh o prod.sh antes de migrar o actualizar.

## Referencias clave
- Guias: DOCKER.md, DEPLOYMENT_GUIDE.md, SERVERS_GUIDE.md, README.md en la raiz.
- Configuracion: .env.example como base para .env/.env.dev.
- Contrato: smart-contracts/VerifiableCredentials.sol y deployments/VerifiableCredentials.json.

