# README - Guía Desde Cero (Servidor Vacío)

Esta guía está pensada para un servidor Linux vacío y cubre:
1. Verificar si el servidor es suficiente para el proyecto.
2. Instalar GitHub Copilot (CLI y opcional VS Code).
3. Ejecutar el proyecto en Docker.

## 1) Verificar si el servidor alcanza para el proyecto

### Requisitos recomendados
- CPU: 2 vCPU
- RAM: 2 GB (mínimo funcional: 1 GB)
- Disco libre: 5 GB (mínimo funcional: 2 GB)
- SO: Ubuntu 20.04+ / Debian 11+
- Docker + Docker Compose plugin

### Diagnóstico rápido
Ya tienes un script listo en el repositorio. Solo ejecútalo en el servidor:

```bash
chmod +x check-server.sh
./check-server.sh
```

Si quieres revisar el contenido del script antes de ejecutarlo:

```bash
cat check-server.sh
```

Salida esperada al final:

```text
=== Veredicto rapido ===
RAM: XXXXMB | Disco libre: XXGB
OK: servidor funcional para despliegue
```

Si prefieres hacerlo manualmente, usa este bloque:

```bash
echo "=== Diagnostico servidor DApp ==="
echo "Host: $(hostname)"
echo "Fecha: $(date)"
echo ""

echo "CPU cores: $(nproc)"
echo "RAM total: $(free -h | awk '/^Mem:/ {print $2}')"
echo "RAM disponible: $(free -h | awk '/^Mem:/ {print $7}')"
echo "Disco total: $(df -h / | awk 'NR==2 {print $2}')"
echo "Disco libre: $(df -h / | awk 'NR==2 {print $4}')"
echo ""

echo "Docker:"
docker --version 2>/dev/null || echo "Docker no instalado"
docker compose version 2>/dev/null || echo "Docker Compose no instalado"
echo ""

echo "Puertos potencialmente en uso (80,443,3000,8000,5432,6379):"
ss -tulpen | grep -E ':80 |:443 |:3000 |:8000 |:5432 |:6379 ' || echo "Sin conflictos detectados"
```

### Veredicto automático (opcional)

```bash
RAM_MB=$(free -m | awk '/^Mem:/ {print $2}')
DISK_GB=$(df / | awk 'NR==2 {print int($4/1024/1024)}')

echo "RAM: ${RAM_MB}MB | Disco libre: ${DISK_GB}GB"

if [ "$RAM_MB" -ge 1024 ] && [ "$DISK_GB" -ge 2 ]; then
  echo "OK: servidor funcional para despliegue"
else
  echo "NO OK: ampliar RAM o disco antes de desplegar"
fi
```

Nota: El script `check-server.sh` ya incluye este veredicto automático.

## 2) Instalar GitHub Copilot CLI

Esta guía usa únicamente GitHub Copilot CLI (terminal).

### 2.1 Instalar Copilot CLI (terminal)

```bash
# Instalar Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verificar
node --version
npm --version

# Instalar Copilot CLI
npm install -g @githubnext/github-copilot-cli

# Verificar (puede variar segun version)
github-copilot-cli --version || echo "Comando instalado, revisa PATH"
```

Autenticación:

```bash
github-copilot-cli auth login
github-copilot-cli auth status
```

Uso básico:

```bash
?? "como desplegar docker compose en produccion"
?? "error port already in use docker compose"
?? "optimizar docker para servidor de 2GB RAM"
```

## 3) Ejecutar el proyecto desde cero

### 3.1 Preparar servidor (si esta vacío)

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl ca-certificates gnupg lsb-release
```

### 3.2 Instalar Docker y Compose plugin

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
newgrp docker

docker --version
docker compose version
```

### 3.3 Clonar proyecto y configurar rama

```bash
git clone https://github.com/TechLab-OTI/tecnologia-blockchain.git
cd tecnologia-blockchain/blockchain-uni
git checkout blockchain
git pull origin blockchain
chmod +x dev.sh prod.sh
chmod +x check-server.sh
```

### 3.4 Configurar variables de entorno

```bash
cp .env.example .env
nano .env
```

Valores mínimos recomendados en `.env`:

```env
POSTGRES_PASSWORD=pon_un_password_fuerte
POSTGRES_DB=credentials_db
ENVIRONMENT=production
NODE_ENV=production
DOMAIN=IP_O_DOMINIO_DEL_SERVIDOR
FRONTEND_PORT=3000
BACKEND_PORT=8000
```

### 3.5 Levantar servicios

```bash
./prod.sh build
./prod.sh start
```

### 3.6 Migrar datos de investigadores (si DB vacía)

```bash
./dev.sh migrate
```

### 3.7 Verificar estado final

```bash
./prod.sh status
curl -I http://localhost
curl http://localhost/api/health
curl http://localhost/api/investigadores
```

## Comando todo-en-uno (base)

```bash
sudo apt update && sudo apt install -y git curl && \
curl -fsSL https://get.docker.com -o get-docker.sh && sudo sh get-docker.sh && \
sudo usermod -aG docker $USER && newgrp docker && \
git clone https://github.com/TechLab-OTI/tecnologia-blockchain.git && \
cd tecnologia-blockchain/blockchain-uni && \
git checkout blockchain && chmod +x *.sh && \
cp .env.example .env && \
./prod.sh build && ./prod.sh start
```

## Troubleshooting rápido

### Puerto ocupado
```bash
ss -tulpen | grep -E ':80 |:443 |:3000 |:8000 |:5432 |:6379 '
```

### Contenedores no levantan
```bash
./prod.sh logs
./prod.sh logs backend
./prod.sh logs frontend
```

### Reinicio limpio
```bash
./prod.sh stop
./prod.sh build --no-cache
./prod.sh start
```

---

Si quieres, en el siguiente paso te dejo una version de esta misma guia ajustada 100% al servidor de tu universidad (IP/puertos/politicas de red).