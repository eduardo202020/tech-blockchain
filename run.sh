#!/bin/bash

# Script para ejecutar todo el sistema Blockchain UNI
# Ejecutar desde la raíz del proyecto: ./run.sh

set -e

# Colores para output
RED='\033[0;31m'  
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

echo_success() {
    echo -e "${GREEN}✅ $1${NC}"  
}

echo_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

echo_error() {
    echo -e "${RED}❌ $1${NC}"
}

echo "🚀 Ejecutando Sistema Blockchain UNI"
echo "===================================="

# Verificar que el setup haya sido ejecutado
if [ ! -f "smart-contracts/package.json" ] || [ ! -d "backend/venv" ] || [ ! -f "frontend/package.json" ]; then
    echo_error "Sistema no configurado. Ejecuta primero: ./setup.sh"
    exit 1
fi

# Verificar si el contrato está desplegado
if [ ! -f "smart-contracts/deployments/VerifiableCredentials.json" ]; then
    echo_warning "Contrato no desplegado. Desplegando ahora..."
    cd smart-contracts
    npm run deploy
    cd ..
    echo_success "Contrato desplegado"
fi

echo_info "Iniciando Backend..."

# Verificar PostgreSQL
echo_info "Verificando PostgreSQL..."
if command -v docker &> /dev/null && docker ps | grep -q postgres-credentials; then
    echo_success "PostgreSQL Docker está corriendo"
elif command -v psql &> /dev/null && psql -U postgres -d credentials_db -c "SELECT 1;" > /dev/null 2>&1; then
    echo_success "PostgreSQL local está disponible"
elif command -v psql &> /dev/null; then
    echo_warning "PostgreSQL encontrado pero base de datos no disponible"
    echo "Intentando crear base de datos..."
    cd backend
    ./setup-postgres.sh > /dev/null 2>&1 || echo_warning "Configuración automática falló"
    cd ..
else
    echo_warning "PostgreSQL no encontrado. El backend funcionará con blockchain únicamente."
    echo "Para habilitar PostgreSQL, ejecuta: ./backend/setup-postgres.sh --docker"
fi

cd backend
source venv/bin/activate

# Ejecutar backend en background
uvicorn main:app --host 0.0.0.0 --port 8000 --reload > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ..

echo_success "Backend iniciado (PID: $BACKEND_PID)"

# Esperar un poco para que el backend inicie
sleep 3

# Verificar que el backend esté corriendo
if kill -0 $BACKEND_PID 2>/dev/null; then
    echo_success "Backend está corriendo en http://localhost:8000"
else
    echo_error "Backend falló al iniciar. Ver backend.log para detalles."
    exit 1
fi

echo_info "Iniciando Frontend..."
cd frontend

# Ejecutar frontend en background  
npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

echo_success "Frontend iniciado (PID: $FRONTEND_PID)"

echo ""
echo "🎉 Sistema ejecutándose!"
echo "======================="
echo ""
echo "🌐 URLs disponibles:"
echo "- 🎨 Frontend:    http://localhost:3001"
echo "- 🔧 Backend API: http://localhost:8000"
echo "- 📖 API Docs:    http://localhost:8000/docs"
echo ""
echo "📝 Logs:"
echo "- Backend: tail -f backend.log"
echo "- Frontend: tail -f frontend.log"
echo ""
echo "🛑 Para detener el sistema:"
echo "   kill $BACKEND_PID $FRONTEND_PID"
echo ""
echo "⌨️  Presiona Ctrl+C para detener todos los servicios"

# Función para limpiar procesos al salir
cleanup() {
    echo ""
    echo_warning "Deteniendo servicios..."
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    echo_success "Servicios detenidos"
    exit 0
}

# Capturar señal de interrupción
trap cleanup INT

# Mantener el script corriendo
while true; do
    # Verificar si los procesos aún están corriendo
    if ! kill -0 $BACKEND_PID 2>/dev/null; then
        echo_error "Backend se detuvo inesperadamente"
        break
    fi
    
    if ! kill -0 $FRONTEND_PID 2>/dev/null; then
        echo_error "Frontend se detuvo inesperadamente"
        break
    fi
    
    sleep 5
done

cleanup