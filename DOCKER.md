# 🐳 Guía Docker - DApp Credenciales Verificables

Documentación completa para ejecutar la aplicación descentralizada de credenciales verificables usando Docker y Docker Compose.

## 📋 Índice

- [Arquitectura](#arquitectura)
- [Requisitos](#requisitos)
- [Configuración Inicial](#configuración-inicial)
- [Desarrollo](#desarrollo)
- [Producción](#producción)
- [Comandos Útiles](#comandos-útiles)
- [Troubleshooting](#troubleshooting)

## 🏗️ Arquitectura

La DApp está compuesta por los siguientes servicios:

```mermaid
graph TB
    subgraph "Docker Network"
        nginx[Nginx Reverse Proxy<br/>:80, :443]
        frontend[Next.js Frontend<br/>:3000]
        backend[FastAPI Backend<br/>:8000]
        postgres[(PostgreSQL<br/>:5432)]
        redis[(Redis Cache<br/>:6379)]
    end
    
    client[Cliente Web] --> nginx
    nginx --> frontend
    nginx --> backend
    backend --> postgres
    backend --> redis
    blockchain[Blockchain] --> backend
```

### Servicios

| Servicio | Puerto | Descripción | Health Check |
|----------|--------|-------------|-------------|
| **nginx** | 80, 443 | Reverse proxy, SSL, load balancer | ✅ |
| **frontend** | 3000 | Interfaz Next.js con Web3 | ✅ |
| **backend** | 8000 | API FastAPI + PostgreSQL | ✅ |
| **postgres** | 5432 | Base de datos principal | ✅ |
| **redis** | 6379 | Cache y sesiones | ✅ |

## 📦 Requisitos

### Software Necesario

```bash
# Verificar versiones
docker --version          # >= 20.10.0
docker-compose --version  # >= 2.0.0
```

### Recursos Mínimos

| Entorno | RAM | CPU | Disco |
|---------|-----|-----|-------|
| **Desarrollo** | 4GB | 2 cores | 10GB |
| **Producción** | 8GB | 4 cores | 50GB |

## ⚙️ Configuración Inicial

### 1. Clonar y Configurar

```bash
# Clonar repositorio
git clone <repository-url>
cd blockchain-uni

# Configurar variables de entorno
cp .env.example .env
nano .env  # Editar variables según entorno
```

### 2. Variables de Entorno Críticas

```bash
# === PRODUCCIÓN - CAMBIAR OBLIGATORIAMENTE ===
POSTGRES_PASSWORD=tu_password_super_seguro
JWT_SECRET_KEY=tu-jwt-secret-muy-seguro
API_SECRET_KEY=tu-api-secret-muy-seguro

# === BLOCKCHAIN ===
NEXT_PUBLIC_RPC_URL=https://your-blockchain-rpc-url
DEPLOYER_PRIVATE_KEY=0x...
CONTRACT_ADDRESS=0x...

# === DOMINIO (Producción) ===
NEXT_PUBLIC_APP_URL=https://tu-dominio.com
```

## 🛠️ Desarrollo

### Inicio Rápido

```bash
# Configurar entorno de desarrollo
cp .env.example .env.dev
./dev.sh start

# Ver logs en tiempo real
./dev.sh logs

# Abrir shell en servicios
./dev.sh shell backend
./dev.sh shell frontend sh
```

### Comandos de Desarrollo

```bash
# Gestión de servicios
./dev.sh start                    # Iniciar todos los servicios
./dev.sh stop                     # Detener todos los servicios  
./dev.sh restart                  # Reiniciar servicios
./dev.sh build                    # Reconstruir imágenes

# Debugging y logs
./dev.sh logs                     # Logs de todos los servicios
./dev.sh logs backend             # Logs específicos del backend
./dev.sh logs frontend --tail=100 # Últimas 100 líneas del frontend

# Shell y debugging
./dev.sh shell backend bash       # Shell bash en backend
./dev.sh shell postgres psql      # Cliente PostgreSQL
./dev.sh shell frontend sh        # Shell Alpine en frontend

# Base de datos
./dev.sh migrate                  # Ejecutar migraciones
./dev.sh test                     # Ejecutar pruebas
./dev.sh status                   # Ver estado y uso

# Limpieza
./dev.sh clean                    # Limpiar containers e imágenes
```

### Hot Reload

- **Frontend**: Cambios automáticos con `CHOKIDAR_USEPOLLING=true`
- **Backend**: Reload automático con `--reload` de uvicorn  
- **Base de datos**: Volumen persistente para mantener datos

### URLs de Desarrollo

```bash
Frontend:    http://localhost:3000
Backend API: http://localhost:8000
API Docs:    http://localhost:8000/docs
PostgreSQL:  localhost:5432
Redis:       localhost:6379
```

## 🚀 Producción

### Despliegue Inicial

```bash
# 1. Configurar variables de producción
cp .env.example .env
nano .env  # ¡CAMBIAR PASSWORDS Y SECRETS!

# 2. Configurar SSL (opcional)
./prod.sh ssl

# 3. Despliegue completo
./prod.sh deploy
```

### Comandos de Producción

```bash
# Despliegue y gestión
./prod.sh deploy                  # Despliegue completo (pull+build+up)
./prod.sh start                   # Iniciar servicios
./prod.sh stop                    # Detener servicios
./prod.sh restart backend         # Reiniciar servicio específico
./prod.sh update                  # Actualizar servicios sin downtime

# Escalado horizontal
./prod.sh scale backend=3         # Escalar backend a 3 instancias
./prod.sh scale frontend=2        # Escalar frontend a 2 instancias

# Monitoreo y logs
./prod.sh monitor                 # Monitor en tiempo real
./prod.sh logs backend --tail=50  # Logs con rotación
./prod.sh health                  # Verificar salud de servicios

# Backup y restauración
./prod.sh backup                  # Backup automático de PostgreSQL
./prod.sh restore backup_file.sql # Restaurar backup específico

# SSL y seguridad
./prod.sh ssl                     # Configurar certificados SSL
./prod.sh cleanup                 # Limpiar logs y datos antiguos
```

### Monitoreo de Producción

```bash
# Ver estado completo
./prod.sh monitor

# Métricas de rendimiento
docker stats

# Logs por servicio
./prod.sh logs nginx --follow
./prod.sh logs backend --since=1h
./prod.sh logs frontend --tail=100
```

## 🔧 Comandos Útiles

### Docker Compose Manual

```bash
# Desarrollo
docker-compose --env-file .env.dev -f docker-compose.dev.yml up -d
docker-compose --env-file .env.dev -f docker-compose.dev.yml logs -f

# Producción  
docker-compose --env-file .env -f docker-compose.yml up -d
docker-compose --env-file .env -f docker-compose.yml ps
```

### Base de Datos

```bash
# Conectar a PostgreSQL
docker-compose exec postgres psql -U postgres -d credentials_db

# Backup manual
docker-compose exec postgres pg_dump -U postgres credentials_db > backup.sql

# Restaurar backup
docker-compose exec -T postgres psql -U postgres -d credentials_db < backup.sql

# Ver tablas y datos
docker-compose exec postgres psql -U postgres -d credentials_db -c "\\dt"
docker-compose exec postgres psql -U postgres -d credentials_db -c "SELECT count(*) FROM investigadores;"
```

### Redis Cache

```bash
# Conectar a Redis
docker-compose exec redis redis-cli

# Ver estadísticas
docker-compose exec redis redis-cli info

# Limpiar cache
docker-compose exec redis redis-cli flushall
```

### Debugging

```bash
# Inspeccionar contenedores
docker-compose exec backend env                    # Variables de entorno
docker-compose exec backend ps aux                 # Procesos activos
docker-compose exec backend ls -la /app           # Archivos de la aplicación

# Ver logs detallados
docker-compose logs --details backend 2>&1 | tail -100

# Verificar conectividad
docker-compose exec backend curl -f http://postgres:5432 || echo "No conecta"
docker-compose exec frontend curl -f http://backend:8000/health
```

## 🔍 Troubleshooting

### Problemas Comunes

#### 1. Error de Conexión PostgreSQL

```bash
# Verificar estado
docker-compose ps postgres

# Ver logs de PostgreSQL
docker-compose logs postgres

# Verificar conectividad
docker-compose exec backend ping postgres
```

**Solución**: Asegurar que PostgreSQL esté healthy antes que el backend arranque.

#### 2. Frontend no Conecta con Backend

```bash
# Verificar variables de entorno
docker-compose exec frontend env | grep NEXT_PUBLIC

# Verificar conectividad
docker-compose exec frontend curl -f http://backend:8000/health
```

**Solución**: Revisar `NEXT_PUBLIC_API_URL` y networking de Docker.

#### 3. Nginx 502 Bad Gateway

```bash
# Verificar upstreams
docker-compose logs nginx
docker-compose exec nginx nginx -t

# Verificar que servicios estén UP
docker-compose ps
```

**Solución**: Asegurar que frontend y backend estén healthy.

#### 4. Problemas de Permisos

```bash
# Verificar owner de archivos
docker-compose exec backend ls -la /app

# Cambiar permisos si es necesario
docker-compose exec --user root backend chown -R app:app /app
```

#### 5. Out of Memory

```bash
# Ver uso de memoria
docker stats --no-stream

# Aumentar límites en docker-compose.yml
services:
  backend:
    deploy:
      resources:
        limits:
          memory: 1G
```

### Logs de Debugging

```bash
# Logs completos con timestamps
docker-compose logs --timestamps --details

# Filtrar por nivel de error
docker-compose logs backend 2>&1 | grep -i error

# Logs en tiempo real con filtros
docker-compose logs -f backend | grep -v "GET /health"
```

### Reinicio Limpio

```bash
# Parada completa y limpieza
docker-compose down --volumes --remove-orphans

# Limpiar todo Docker  
docker system prune -af --volumes

# Reconstruir desde cero
docker-compose build --no-cache
docker-compose up -d
```

## 📊 Monitoreo y Métricas

### Health Checks

Todos los servicios tienen health checks configurados:

- **postgres**: `pg_isready` cada 30s
- **redis**: `redis-cli ping` cada 30s  
- **backend**: `curl /health` cada 30s
- **frontend**: `wget /` cada 30s
- **nginx**: `nginx -t` cada 30s

### Métricas Disponibles

```bash
# Uso de recursos por contenedor
docker stats

# Estado de servicios
docker-compose ps

# Logs agregados con métricas
docker-compose logs --since=1h | grep "GET\|POST\|PUT\|DELETE" | wc -l
```

---

## 🎯 Próximos Pasos

### Optimizaciones Adicionales

1. **CI/CD**: GitHub Actions para deployment automático
2. **Monitoring**: Prometheus + Grafana 
3. **Logs**: ELK Stack para agregación
4. **Security**: Vulnerability scanning
5. **Performance**: CDN para assets estáticos

### Escalabilidad

- Load balancer con múltiples instancias de Nginx
- Cluster de PostgreSQL con replicación
- Redis Cluster para alta disponibilidad  
- Separación de servicios por microservicios

¡La DApp está lista para desarrollo y producción con Docker! 🚀