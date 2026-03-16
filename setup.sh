#!/bin/bash

# Script de instalación rápida para el proyecto Blockchain UNI
# Ejecutar desde la raíz del proyecto: ./setup.sh

set -e

echo "🚀 Configurando proyecto Blockchain UNI..."
echo "======================================"

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

echo_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

echo_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Verificar Node.js
if ! command -v node &> /dev/null; then
    echo_error "Node.js no está instalado. Instala Node.js 18+ primero."
    exit 1
fi

# Verificar Python
if ! command -v python3 &> /dev/null; then
    echo_error "Python 3 no está instalado. Instala Python 3.8+ primero."
    exit 1
fi

echo "📦 Configurando Smart Contracts..."
cd smart-contracts
npm install > /dev/null 2>&1
echo_success "Dependencias de Smart Contracts instaladas"

if [ ! -f ".env.local" ]; then
    cp .env.example .env.local
    echo_success "Archivo .env.local creado para Smart Contracts"
else
    echo_warning ".env.local ya existe en Smart Contracts"
fi

echo "🔨 Compilando contratos..."
npm run compile > /dev/null 2>&1
echo_success "Contratos compilados exitosamente"

echo "🐍 Configurando Backend..."
cd ../backend

if [ ! -d "venv" ]; then
    echo "Creando entorno virtual de Python..."
    python3 -m venv venv
    echo_success "Entorno virtual creado"
fi

source venv/bin/activate
pip install -r requirements.txt > /dev/null 2>&1  
echo_success "Dependencias del Backend instaladas"

# Configurar PostgreSQL
echo "🐘 Configurando PostgreSQL..."
if command -v docker &> /dev/null; then
    echo "Docker encontrado, configurando PostgreSQL con Docker..."
    ./setup-postgres.sh --docker > /dev/null 2>&1
    echo_success "PostgreSQL configurado con Docker"
elif command -v psql &> /dev/null; then
    echo "PostgreSQL local encontrado, configurando base de datos..."
    ./setup-postgres.sh > /dev/null 2>&1  
    echo_success "PostgreSQL local configurado"
else
    echo_warning "PostgreSQL no encontrado. Configuración manual requerida:"
    echo "  1. Instala PostgreSQL o Docker"
    echo "  2. Ejecuta: ./backend/setup-postgres.sh --help"
fi

if [ ! -f ".env.local" ]; then
    cp .env.example .env.local
    echo_success "Archivo .env.local creado para Backend"
else
    echo_warning ".env.local ya existe en Backend"
fi

echo "🎨 Configurando Frontend..."
cd ../frontend
npm install > /dev/null 2>&1
echo_success "Dependencias del Frontend instaladas"

if [ ! -f ".env.local" ]; then
    cp .env.example .env.local
    echo_success "Archivo .env.local creado para Frontend"
else
    echo_warning ".env.local ya existe en Frontend"
fi

cd ..

echo ""
echo "🎉 ¡Configuración completada!"
echo "=============================="
echo ""
echo "📋 Próximos pasos:"
echo "1. Desplegar el contrato:"
echo "   cd smart-contracts && npm run deploy"
echo ""
echo "2. Ejecutar el backend:"
echo "   cd backend && source venv/bin/activate && uvicorn main:app --host 0.0.0.0 --port 8000 --reload"
echo ""
echo "3. Ejecutar el frontend (en otra terminal):"
echo "   cd frontend && npm run dev"
echo ""
echo "🌐 URLs una vez ejecutado:"
echo "- Frontend: http://localhost:3001"
echo "- Backend API: http://localhost:8000" 
echo "- API Docs: http://localhost:8000/docs"
echo "- Health Check: http://localhost:8000/health"
echo ""
echo "🐘 PostgreSQL:"
echo "- Base de datos: credentials_db"
echo "- Puerto: 5432"
echo "- Analytics: http://localhost:8000/analytics"
echo ""
echo_warning "Recuerda configurar MetaMask con la red Tenderly (ver README.md)"