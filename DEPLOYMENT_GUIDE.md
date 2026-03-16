# 🚀 GUÍA COMPLETA DE DESPLIEGUE EN SERVIDOR

## 📋 Prerrequisitos en Servidor Destino

### 1. Instalar Docker y Docker Compose
```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Agregar usuario a grupo docker
sudo usermod -aG docker $USER

# Instalar Docker Compose (v2)
sudo curl -L "https://github.com/docker/compose/releases/download/v2.24.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Reiniciar sesión para aplicar permisos
newgrp docker
```

### 2. Configurar Firewall (si está activo)
```bash
# Permitir puertos necesarios
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw allow 22    # SSH

# Para desarrollo (opcional)
sudo ufw allow 3000  # Frontend dev
sudo ufw allow 8000  # Backend dev
```

## 🆕 Instalación Desde Cero (Recomendada)

Este flujo simula un servidor nuevo sin exportaciones previas.

### 3. Clonar repositorio y preparar rama
```bash
git clone https://github.com/TechLab-OTI/tecnologia-blockchain.git
cd tecnologia-blockchain/blockchain-uni
git checkout blockchain
chmod +x dev.sh prod.sh
```

### 4. Levantar entorno DEV por primera vez
```bash
# Crear archivo de entorno solo si no existe
[ -f .env.dev ] || cp .env.example .env.dev

# Iniciar servicios de desarrollo
./dev.sh start

# Cargar investigadores base en PostgreSQL
./dev.sh migrate

# Verificar estado y endpoints
./dev.sh status
curl -I http://localhost:3000
curl -I http://localhost:8000/docs
curl -I http://localhost:8000/investigadores
```

Si todo está correcto, ya puedes validar flujo funcional en:

- `http://localhost:3000/admin/credenciales`
- `http://localhost:3000/mis-credenciales/perfil`

### 5. Deploy de Producción Desde Cero (Checklist Ejecutable)
Usa este bloque luego de validar DEV o directamente en un servidor nuevo.

```bash
# 1) (Opcional) Si vienes de dev, detén dev para liberar puertos
./dev.sh stop

# 2) Preparar entorno prod
[ -f .env ] || cp .env.example .env
nano .env

# 3) Variables obligatorias (minimo)
# ENVIRONMENT=production
# POSTGRES_DB=credentials_db
# POSTGRES_USER=postgres
# POSTGRES_PASSWORD=<password-seguro>
# BACKEND_RPC_URL=http://127.0.0.1:8545
# BACKEND_CHAIN_ID=31337
# NEXT_PUBLIC_RPC_URL=http://<IP_O_DOMINIO_DEL_SERVIDOR>:8545
# NEXT_PUBLIC_CHAIN_ID=31337

# 4) Levantar stack prod
./prod.sh start
./prod.sh health

# 5) Cargar investigadores base (si la DB esta vacia)
docker compose --env-file .env -f docker-compose.yml exec backend python migrate_investigadores.py

# 6) Verificar endpoints clave
curl -I http://localhost
curl -I http://localhost/api/investigadores
curl -I http://localhost/api/issuers

# 7) Verificar acceso admin por wallet
curl http://localhost/api/auth/admin-access/<WALLET_ADMIN>
```

Notas importantes:

- Si `/api/issuers` responde `503`, revisa `BACKEND_RPC_URL` y `BACKEND_CHAIN_ID` en `.env`.
- El backend en prod necesita acceso a `deployments` y `artifacts` (ya contemplado en `docker-compose.yml`).
- Si `can_access_admin` sale `false`, confirma rol `admin` + wallet registrada del usuario en la tabla `investigadores`.

### 5.1 Cambiar de Tenderly a Red Local del Servidor
Usa este flujo cuando quieras que todo el stack apunte a la blockchain local ya desplegada en el mismo servidor.

```bash
# 1) Verifica chainId real de tu nodo local
curl -s -X POST http://127.0.0.1:8545 \
	-H "Content-Type: application/json" \
	--data '{"jsonrpc":"2.0","method":"eth_chainId","params":[],"id":1}'

# 2) Edita .env y separa RPC backend/frontend
nano .env

# Ejemplo recomendado en .env:
# BACKEND_RPC_URL=http://127.0.0.1:8545
# BACKEND_CHAIN_ID=31337
# NEXT_PUBLIC_RPC_URL=http://<IP_O_DOMINIO_DEL_SERVIDOR>:8545
# NEXT_PUBLIC_CHAIN_ID=31337

# 3) Asegura deployment del contrato para ESA red
# Archivo requerido: frontend/deployments/VerifiableCredentials.json

# 4) Rebuild completo para aplicar variables en frontend y backend
./prod.sh stop
./prod.sh update
./prod.sh health

# 5) Validaciones finales
curl -I http://localhost/api/issuers
curl http://localhost/api/auth/admin-access/<WALLET_ADMIN>
```

Notas clave de este cambio:

- `BACKEND_RPC_URL` puede ser interno (`127.0.0.1`) porque lo usa el contenedor backend.
- `NEXT_PUBLIC_RPC_URL` debe ser accesible desde el navegador del usuario (no usar `localhost` en producción).
- Si cambias de red, recuerda que debes tener contrato desplegado y emisores autorizados en esa nueva red.

## 🚁 Transferencia y Despliegue

### 6. Transferir Proyecto al Servidor (Alternativa con export)
```bash
# En tu máquina local (desde directorio del proyecto)
rsync -avz --progress export_20260307_135644.tar.gz user@servidor-ip:/home/user/

# O con scp
scp export_20260307_135644.tar.gz user@servidor-ip:/home/user/
```

### 7. Extraer y Configurar en Servidor
```bash
# Conectar al servidor
ssh user@servidor-ip

# Extraer proyecto
cd /home/user
tar -xzf export_20260307_135644.tar.gz
cd export_20260307_135644

# Hacer scripts ejecutables
chmod +x dev.sh prod.sh

# Ver guía incluida
cat MIGRATION_GUIDE.md
```

### 8. Restaurar backup (solo alternativa con export)
Si transferiste un `database_backup.sql`, restaura antes de iniciar servicios finales:

```bash
docker compose --env-file .env -f docker-compose.yml up postgres -d
sleep 30
docker compose --env-file .env -f docker-compose.yml exec -T postgres psql -U postgres -d postgres -c "CREATE DATABASE credentials_db;"
docker compose --env-file .env -f docker-compose.yml exec -T postgres psql -U postgres -d credentials_db < database_backup.sql
```

Luego continúa con el paso `5` (deploy de producción desde cero).

## 🔐 Configuración SSL (Producción)

### 9. SSL Automático con Let's Encrypt
```bash
# El contenedor nginx generará SSL automáticamente
# Solo necesitas:
# 1. Apuntar tu dominio al servidor
# 2. Configurar DOMAIN y SSL_EMAIL en .env
# 3. Ejecutar ./prod.sh start
```

## 📊 Monitoreo y Mantenimiento

### 10. Comandos Útiles de Gestión
```bash
# Ver logs en tiempo real
./prod.sh logs
./prod.sh logs backend
./prod.sh logs frontend

# Estados de servicios
./prod.sh status

# Backup de datos
./prod.sh backup  # (si agregaste la función)

# Reiniciar servicios
./prod.sh restart

# Actualizar código (deploy continuo)
git pull
./prod.sh build
./prod.sh restart
```

### 11. Backup Automático (Recomendado)
```bash
# Crear cron job para backup diario
crontab -e

# Agregar línea (backup diario a las 2 AM)
0 2 * * * cd /path/to/dapp && ./prod.sh backup >> /var/log/dapp-backup.log 2>&1
```

## 🚨 Troubleshooting Común

### Problemas de Puertos
```bash
# Ver puertos ocupados
sudo netstat -tlnp | grep :80
sudo netstat -tlnp | grep :443

# Liberar puertos si es necesario
sudo systemctl stop apache2  # Si hay Apache
sudo systemctl stop nginx    # Si hay Nginx nativo
```

### Problemas de Memoria
```bash
# Verificar recursos
docker system df
free -h

# Limpiar Docker si es necesario
docker system prune -f
```

### Problemas de Permisos
```bash
# Verificar permisos Docker
groups $USER
sudo chmod 666 /var/run/docker.sock  # Temporal

# Reiniciar Docker
sudo systemctl restart docker
```

## 🎯 URLs Finales

### Desarrollo:
- Frontend: `http://servidor-ip:3000`
- Backend API: `http://servidor-ip:8000`
- Docs API: `http://servidor-ip:8000/docs`

### Producción:
- Frontend: `https://tu-dominio.com`
- Backend API: `https://tu-dominio.com/api`
- Docs API: `https://tu-dominio.com/api/docs`

## 🔄 Actualizaciones Futuras

```bash
# En desarrollo
git pull origin main
./dev.sh build --no-cache
./dev.sh restart

# En producción  
git pull origin main
./prod.sh build --no-cache
./prod.sh restart

# Backup antes de actualizar (recomendado)
./prod.sh backup
```

---

## ✅ Checklist de Despliegue

- [ ] Docker y Docker Compose instalados
- [ ] Firewall configurado
- [ ] Proyecto transferido y extraído
- [ ] Variables de entorno configuradas (.env)
- [ ] Scripts ejecutables (chmod +x)
- [ ] Base de datos restaurada
- [ ] Servicios iniciados
- [ ] URLs accesibles
- [ ] SSL configurado (producción)
- [ ] Backup automático configurado
- [ ] Monitoring configurado

**🚀 ¡Listo! Tu DApp está desplegada y funcionando en producción.**