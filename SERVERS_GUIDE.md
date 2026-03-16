

## 🔍 **VERIFICACIÓN DE COMPATIBILIDAD DEL SERVIDOR**

### **🖥️ Comandos de Diagnóstico Completo**

Ejecuta estos comandos en tu servidor para verificar si es compatible con la DApp:

```bash
echo "=== 🔍 DIAGNÓSTICO COMPLETO DEL SERVIDOR ===" 
echo "Fecha: $(date)"
echo "Servidor: $(hostname -f)"
echo ""

echo "📊 RECURSOS DEL SISTEMA:"
echo "CPU: $(nproc) cores"
echo "RAM Total: $(free -h | grep '^Mem:' | awk '{print $2}')"
echo "RAM Disponible: $(free -h | grep '^Mem:' | awk '{print $7}')"
echo "Almacenamiento: $(df -h / | tail -1 | awk '{print $2}') total, $(df -h / | tail -1 | awk '{print $4}') disponible"
echo ""

echo "🐧 SISTEMA OPERATIVO:"
lsb_release -d 2>/dev/null || cat /etc/os-release | grep PRETTY_NAME
uname -r
echo ""

echo "🐳 DOCKER Y DOCKER COMPOSE:"
docker --version 2>/dev/null || echo "❌ Docker NO instalado"
docker compose version 2>/dev/null || echo "❌ Docker Compose NO instalado"
echo ""

echo "🔗 CONECTIVIDAD:"
echo "IP Publica: $(curl -s ifconfig.me 2>/dev/null || echo 'No disponible')"
echo "DNS funciona: $(nslookup google.com >/dev/null 2>&1 && echo '✅ SI' || echo '❌ NO')"
echo ""

echo "📦 HERRAMIENTAS NECESARIAS:"
git --version 2>/dev/null || echo "❌ Git NO instalado"
curl --version 2>/dev/null | head -1 || echo "❌ Curl NO instalado"
which nano >/dev/null 2>&1 && echo "✅ Nano disponible" || echo "❌ Nano NO disponible"
echo ""

echo "🔐 PUERTOS DISPONIBLES:"
netstat -tlnp 2>/dev/null | grep -E ":80 |:443 |:3000 |:8000 " | head -10 || echo "Sin conflictos de puertos detectados"
echo ""

echo "💾 ESPACIO REQUERIDO VS DISPONIBLE:"
AVAILABLE_GB=$(df / | tail -1 | awk '{print int($4/1024/1024)}')
echo "Disponible: ${AVAILABLE_GB}GB"
echo "Requerido mínimo: 2GB"
echo "Requerido recomendado: 5GB"
if [ $AVAILABLE_GB -ge 5 ]; then
    echo "✅ Espacio EXCELENTE"
elif [ $AVAILABLE_GB -ge 2 ]; then
    echo "⚠️ Espacio SUFICIENTE (mínimo)"
else
    echo "❌ Espacio INSUFICIENTE"
fi
echo ""

echo "🧠 MEMORIA RAM:"
AVAILABLE_MB=$(free -m | grep '^Mem:' | awk '{print $7}')
echo "RAM disponible: ${AVAILABLE_MB}MB"
echo "Requerido mínimo: 512MB"
echo "Requerido recomendado: 1024MB"
if [ $AVAILABLE_MB -ge 1024 ]; then
    echo "✅ RAM EXCELENTE"
elif [ $AVAILABLE_MB -ge 512 ]; then
    echo "⚠️ RAM SUFICIENTE (mínimo)"
else
    echo "❌ RAM INSUFICIENTE"
fi
echo ""

echo "🎯 VEREDICTO FINAL:"
DOCKER_OK=$(docker --version >/dev/null 2>&1 && echo 1 || echo 0)
SPACE_OK=$([ $AVAILABLE_GB -ge 2 ] && echo 1 || echo 0)
RAM_OK=$([ $AVAILABLE_MB -ge 512 ] && echo 1 || echo 0)

if [ $DOCKER_OK -eq 1 ] && [ $SPACE_OK -eq 1 ] && [ $RAM_OK -eq 1 ]; then
    echo "🎉 ✅ SERVIDOR COMPATIBLE - Listo para desplegar la DApp"
    echo "👉 Ejecuta: git clone https://github.com/TechLab-OTI/tecnologia-blockchain.git"
elif [ $DOCKER_OK -eq 0 ]; then
    echo "⚠️ INSTALAR DOCKER REQUERIDO"
    echo "👉 Ejecuta: curl -fsSL https://get.docker.com -o get-docker.sh && sudo sh get-docker.sh"
else
    echo "❌ SERVIDOR NO COMPATIBLE - Recursos insuficientes"
    echo "👉 Considera un servidor con más RAM/almacenamiento"
fi
```

### **🚀 Script de Verificación Rápida**

Guarda este script como `check-server.sh` y ejecútalo:

```bash
# Crear script de verificación
cat > check-server.sh << 'EOF'
#!/bin/bash
clear
echo "🔍 VERIFICACIÓN RÁPIDA DEL SERVIDOR PARA DAPP BLOCKCHAIN"
echo "================================================="
echo ""

# Verificar recursos mínimos
RAM_MB=$(free -m | grep '^Mem:' | awk '{print $2}')
AVAILABLE_GB=$(df / | tail -1 | awk '{print int($4/1024/1024)}')
CPU_CORES=$(nproc)

echo "📊 Recursos del servidor:"
echo "   CPU: $CPU_CORES cores"
echo "   RAM: ${RAM_MB}MB"
echo "   Almacenamiento disponible: ${AVAILABLE_GB}GB"
echo ""

# Verificar compatibilidad
COMPATIBLE=true

if [ $RAM_MB -lt 1024 ]; then
    echo "⚠️  RAM: ${RAM_MB}MB (Recomendado: 1GB+)"
    if [ $RAM_MB -lt 512 ]; then
        echo "❌ RAM insuficiente para producción"
        COMPATIBLE=false
    fi
else
    echo "✅ RAM: ${RAM_MB}MB - Excelente"
fi

if [ $AVAILABLE_GB -lt 5 ]; then
    echo "⚠️  Almacenamiento: ${AVAILABLE_GB}GB (Recomendado: 5GB+)"
    if [ $AVAILABLE_GB -lt 2 ]; then
        echo "❌ Almacenamiento insuficiente"
        COMPATIBLE=false
    fi
else
    echo "✅ Almacenamiento: ${AVAILABLE_GB}GB - Excelente"
fi

# Verificar Docker
if docker --version >/dev/null 2>&1; then
    echo "✅ Docker: $(docker --version)"
else
    echo "❌ Docker no instalado"
    COMPATIBLE=false
fi

echo ""
echo "🎯 VEREDICTO:"
if [ "$COMPATIBLE" = true ]; then
    echo "🎉 ✅ SERVIDOR COMPATIBLE"
    echo ""
    echo "🚀 Comandos para desplegar:"
    echo "git clone https://github.com/TechLab-OTI/tecnologia-blockchain.git"
    echo "cd tecnologia-blockchain/blockchain-uni"
    echo "git checkout blockchain"
    echo "chmod +x *.sh"
    echo "./prod.sh start"
else
    echo "❌ SERVIDOR NO COMPATIBLE"
    echo ""
    echo "🔧 Acciones requeridas:"
    [ $RAM_MB -lt 512 ] && echo "- Upgrade RAM a mínimo 1GB"
    [ $AVAILABLE_GB -lt 2 ] && echo "- Liberar/expandir almacenamiento"
    ! docker --version >/dev/null 2>&1 && echo "- Instalar Docker"
fi

echo ""
echo "📖 Guía completa: README.md sección 'SERVIDOR UNIVERSITARIO'"
EOF

# Hacer ejecutable y correr
chmod +x check-server.sh
./check-server.sh
```

### **💯 Benchmarks de Rendimiento**

```bash
# Test de CPU (tiempo de compilación aproximado)
echo "🧮 Test CPU (mayor = mejor):"
time echo "scale=5000; 4*a(1)" | bc -l >/dev/null

# Test de I/O (velocidad Docker pulls)
echo "💾 Test de I/O de red:"
time docker pull hello-world >/dev/null 2>&1

# Test de RAM disponible para contenedores
echo "🧠 RAM disponible para Docker:"
docker run --rm alpine free -h

# Test de compilación Docker (simulado)
echo "🐳 Test build de contenedor:"
time docker run --rm alpine apk add --no-cache nodejs npm >/dev/null 2>&1
```

---

## 🤖 **GITHUB COPILOT PARA DESPLIEGUE ASISTIDO**

### **📋 Instalación de GitHub Copilot CLI**

GitHub Copilot CLI te ayudará con comandos de despliegue, troubleshooting y optimización:

#### **PASO 1: Instalar Node.js (si no está instalado)**
```bash
# En Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# En CentOS/RHEL/Amazon Linux  
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo yum install -y nodejs

# Verificar instalación
node --version && npm --version
```

#### **PASO 2: Instalar GitHub Copilot CLI**
```bash
# Instalar Copilot CLI globalmente
npm install -g @githubnext/github-copilot-cli

# Verificar instalación
github-copilot-cli --version
```

#### **PASO 3: Configurar autenticación**
```bash
# Autenticar con GitHub (requiere cuenta con Copilot)
github-copilot-cli auth login

# Verificar autenticación
github-copilot-cli auth status
```

### **🚀 Comandos Copilot para Despliegue**

Una vez instalado, puedes usar estos comandos asistidos:

```bash
# Ayuda con comandos Docker
?? "como desplegar una aplicación docker en producción"

# Troubleshooting específico
?? "docker container no arranca error port already in use"

# Optimización de recursos
?? "optimizar configuración docker para servidor con 2GB RAM"

# Monitoring y logs
?? "como monitorear contenedores docker en producción"

# Backup y mantenimiento
?? "script backup automatico postgresql docker"

# Configuración SSL
?? "configurar nginx reverse proxy con ssl lets encrypt"
```

### **🎯 Copilot Queries Específicas para tu DApp**

#### **Para troubleshooting común:**
```bash
# Problemas de build
?? "docker build failing lru-dict compilation error python"

# Problemas de conectividad
?? "backend docker container cant connect to postgres"

# Performance issues
?? "nextjs frontend slow docker container optimization"

# Security hardening  
?? "secure docker compose production postgresql passwords"
```

#### **Para optimización:**
```bash
# Multi-stage builds
?? "optimize dockerfile multi-stage build python fastapi"

# Resource limits
?? "docker compose resource limits memory cpu production"

# Health checks
?? "docker healthcheck fastapi postgresql redis containers"

# Scaling
?? "scale docker compose multiple instances load balancer"
```

### **📱 Alternative: Copilot Chat en VS Code**

Si prefieres interfaz gráfica, instala **GitHub Copilot Chat** en VS Code:

#### **PASO 1: Instalar VS Code (si no está instalado)**
```bash
# Descargar e instalar VS Code
wget -qO- https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor > packages.microsoft.gpg
sudo install -o root -g root -m 644 packages.microsoft.gpg /etc/apt/trusted.gpg.d/
echo "deb [arch=amd64,arm64,armhf signed-by=/etc/apt/trusted.gpg.d/packages.microsoft.gpg] https://packages.microsoft.com/repos/code stable main" | sudo tee /etc/apt/sources.list.d/vscode.list
sudo apt update && sudo apt install code

# Abrir VS Code en el directorio del proyecto
code .
```

#### **PASO 2: Instalar extensiones**
```bash
# Instalar extensiones necesarias
code --install-extension GitHub.copilot
code --install-extension GitHub.copilot-chat
code --install-extension ms-azuretools.vscode-docker
code --install-extension ms-vscode-remote.remote-ssh
```

#### **PASO 3: Usar Copilot Chat**
1. Abre VS Code en tu directorio del proyecto
2. Presiona `Ctrl+Shift+I` para abrir Copilot Chat
3. Haz preguntas específicas sobre tu despliegue:

```
@workspace Explica la configuración de docker-compose.yml
@workspace Como optimizar el Dockerfile del backend
@workspace Troubleshoot error de conexión PostgreSQL
@workspace Genera script de backup para producción
```

### **🔧 Comandos Asistidos Frecuentes**

#### **Despliegue inicial:**
```bash
?? "deploy docker compose application first time production server setup"
```

#### **Troubleshooting:**
```bash  
?? "container keeps restarting exit code 1 troubleshoot"
?? "port already in use docker compose conflict resolution"
?? "out of memory docker container killed investigation"
```

#### **Mantenimiento:**
```bash
?? "update docker containers zero downtime deployment"
?? "backup postgresql docker volume automated script"  
?? "monitor docker containers resource usage alerts"
```

#### **Security:**
```bash
?? "harden docker containers production security checklist"
?? "setup fail2ban docker exposed ports protection"
?? "configure firewall docker compose services"
```

### **🎓 Prompts Optimizados para tu Proyecto**

```bash
# Contexto específico de tu DApp
?? "I have a blockchain DApp with Next.js frontend, FastAPI backend, PostgreSQL database, and Redis cache running in Docker containers. How do I optimize for a 2GB RAM server?"

# Monitoreo específico
?? "Monitor blockchain DApp performance: track API response times, database queries, and container health in docker compose setup"

# Scaling específico  
?? "Scale blockchain credentials DApp: multiple backend instances behind load balancer with shared PostgreSQL and Redis"
```

**💡 Con GitHub Copilot tendrás un asistente experto 24/7 para resolver cualquier problema de despliegue, optimización y mantenimiento de tu DApp!**

**¡Tu proyecto está listo para desplegarse en cualquier servidor! 🚀**