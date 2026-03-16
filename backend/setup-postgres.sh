#!/bin/bash

# Script para configurar PostgreSQL para el backend de Credenciales Verificables

set -e

echo "🐘 Configurando PostgreSQL para Credenciales Verificables..."

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuración por defecto
DB_NAME="credentials_db"
DB_USER="postgres"
DB_PASSWORD="postgres"
DB_HOST="localhost"
DB_PORT="5432"

# Función para mostrar ayuda
show_help() {
    echo "Uso: $0 [opciones]"
    echo "Opciones:"
    echo "  -h, --help           Mostrar esta ayuda"
    echo "  -d, --database NAME  Nombre de la base de datos (default: credentials_db)"
    echo "  -u, --user USER      Usuario de PostgreSQL (default: postgres)"
    echo "  -p, --password PASS  Contraseña de PostgreSQL (default: postgres)"
    echo "  --host HOST          Host de PostgreSQL (default: localhost)"
    echo "  --port PORT          Puerto de PostgreSQL (default: 5432)"
    echo "  --docker             Usar contenedor Docker para PostgreSQL"
    echo "  --install            Instalar PostgreSQL en el sistema"
}

# Parsear argumentos
DOCKER_MODE=false
INSTALL_MODE=false

while [[ $# -gt 0 ]]; do
    case $1 in
        -h|--help)
            show_help
            exit 0
            ;;
        -d|--database)
            DB_NAME="$2"
            shift 2
            ;;
        -u|--user)
            DB_USER="$2"
            shift 2
            ;;
        -p|--password)
            DB_PASSWORD="$2"
            shift 2
            ;;
        --host)
            DB_HOST="$2"
            shift 2
            ;;
        --port)
            DB_PORT="$2"
            shift 2
            ;;
        --docker)
            DOCKER_MODE=true
            shift
            ;;
        --install)
            INSTALL_MODE=true
            shift
            ;;
        *)
            echo -e "${RED}❌ Opción desconocida: $1${NC}"
            show_help
            exit 1
            ;;
    esac
done

# Función para verificar si PostgreSQL está disponible
check_postgres() {
    if command -v psql >/dev/null 2>&1; then
        return 0
    else
        return 1
    fi
}

# Función para instalar PostgreSQL
install_postgres() {
    echo -e "${YELLOW}📦 Instalando PostgreSQL...${NC}"
    
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        if command -v apt-get >/dev/null 2>&1; then
            sudo apt-get update
            sudo apt-get install -y postgresql postgresql-contrib
        elif command -v yum >/dev/null 2>&1; then
            sudo yum install -y postgresql postgresql-server postgresql-contrib
            sudo postgresql-setup initdb
        elif command -v pacman >/dev/null 2>&1; then
            sudo pacman -S postgresql
        fi
        
        # Iniciar servicio
        sudo systemctl start postgresql
        sudo systemctl enable postgresql
        
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        if command -v brew >/dev/null 2>&1; then
            brew install postgresql
            brew services start postgresql
        else
            echo -e "${RED}❌ Homebrew no encontrado. Instálalo desde https://brew.sh/${NC}"
            exit 1
        fi
    else
        echo -e "${RED}❌ Sistema operativo no soportado para instalación automática${NC}"
        exit 1
    fi
}

# Función para configurar Docker PostgreSQL
setup_docker_postgres() {
    echo -e "${YELLOW}🐳 Configurando PostgreSQL con Docker...${NC}"
    
    if ! command -v docker >/dev/null 2>&1; then
        echo -e "${RED}❌ Docker no encontrado. Instálalo desde https://docker.com/${NC}"
        exit 1
    fi
    
    # Detener contenedor existente si existe
    docker stop postgres-credentials 2>/dev/null || true
    docker rm postgres-credentials 2>/dev/null || true
    
    # Ejecutar PostgreSQL en Docker
    echo "Iniciando contenedor PostgreSQL..."
    docker run -d \
        --name postgres-credentials \
        -e POSTGRES_DB="$DB_NAME" \
        -e POSTGRES_USER="$DB_USER" \
        -e POSTGRES_PASSWORD="$DB_PASSWORD" \
        -p "$DB_PORT:5432" \
        -v postgres_data:/var/lib/postgresql/data \
        postgres:15
    
    echo "Esperando que PostgreSQL esté listo..."
    sleep 10
    
    # Verificar conexión
    if docker exec postgres-credentials pg_isready -U "$DB_USER"; then
        echo -e "${GREEN}✅ PostgreSQL Docker listo${NC}"
    else
        echo -e "${RED}❌ Error iniciando PostgreSQL Docker${NC}"
        exit 1
    fi
    
    DB_HOST="localhost"
}

# Función para crear base de datos
create_database() {
    echo -e "${YELLOW}🗄️ Creando base de datos...${NC}"
    
    # Crear base de datos si no existe
    PGPASSWORD="$DB_PASSWORD" createdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$DB_NAME" 2>/dev/null || {
        echo "Base de datos ya existe o error creándola"
    }
    
    # Verificar conexión
    if PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1;" >/dev/null 2>&1; then
        echo -e "${GREEN}✅ Conexión a base de datos exitosa${NC}"
    else
        echo -e "${RED}❌ Error conectando a la base de datos${NC}"
        exit 1
    fi
}

# Función para generar archivo .env
generate_env() {
    echo -e "${YELLOW}📄 Generando archivo .env...${NC}"
    
    DATABASE_URL="postgresql://$DB_USER:$DB_PASSWORD@$DB_HOST:$DB_PORT/$DB_NAME"
    
    cat > .env << EOF
# Configuración de Base de Datos PostgreSQL
DATABASE_URL=$DATABASE_URL
DB_HOST=$DB_HOST
DB_PORT=$DB_PORT
DB_NAME=$DB_NAME
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD

# Configuración generada automáticamente
GENERATED_AT=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
SETUP_MODE=$([[ $DOCKER_MODE == true ]] && echo "docker" || echo "local")
EOF
    
    echo -e "${GREEN}✅ Archivo .env creado${NC}"
}

# Función principal
main() {
    echo -e "${GREEN}🚀 Iniciando configuración de PostgreSQL...${NC}"
    
    if [[ $INSTALL_MODE == true ]]; then
        if ! check_postgres; then
            install_postgres
        else
            echo -e "${GREEN}✅ PostgreSQL ya está instalado${NC}"
        fi
    fi
    
    if [[ $DOCKER_MODE == true ]]; then
        setup_docker_postgres
    else
        if ! check_postgres; then
            echo -e "${RED}❌ PostgreSQL no encontrado. Usa --install para instalarlo o --docker para usar Docker${NC}"
            exit 1
        fi
        
        echo -e "${GREEN}✅ PostgreSQL encontrado${NC}"
    fi
    
    create_database
    generate_env
    
    echo ""
    echo -e "${GREEN}🎉 ¡Configuración completada!${NC}"
    echo ""
    echo "📋 Información de conexión:"
    echo "   Host: $DB_HOST"
    echo "   Puerto: $DB_PORT"
    echo "   Base de datos: $DB_NAME"
    echo "   Usuario: $DB_USER"
    echo ""
    
    # Migrar investigadores desde JSON
    echo -e "${YELLOW}📦 Migrando investigadores desde JSON...${NC}"
    if python migrate_investigadores.py; then
        echo -e "${GREEN}✅ Migración de investigadores completada${NC}"
    else
        echo -e "${YELLOW}⚠️  Error en migración de investigadores - continuando...${NC}"
    fi
    echo ""
    
    echo "🔧 Próximos pasos:"
    echo "   1. Ejecuta: pip install -r requirements.txt"
    echo "   2. Ejecuta: python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"
    echo "   3. Visita: http://localhost:8000/health"
    echo "   4. Prueba: http://localhost:8000/investigadores"
    echo ""
    
    if [[ $DOCKER_MODE == true ]]; then
        echo "🐳 Para detener PostgreSQL Docker:"
        echo "   docker stop postgres-credentials"
        echo ""
    fi
}

# Ejecutar función principal
main