#!/bin/bash
# Script para desarrollo con Docker Compose
# Uso: ./dev.sh [comando]

set -e

# Colores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Variables
ENV_FILE=".env.dev"
COMPOSE_FILE="docker-compose.dev.yml"

show_help() {
    echo "🐳 Docker Development Helper para DApp Credenciales Verificables"
    echo ""
    echo "Uso: $0 [comando]"
    echo ""
    echo "Comandos disponibles:"
    echo "  start     - Iniciar todos los servicios en desarrollo"
    echo "  stop      - Detener todos los servicios"
    echo "  restart   - Reiniciar todos los servicios"
    echo "  build     - Construir/reconstruir imágenes"
    echo "  logs      - Ver logs en tiempo real"
    echo "  shell     - Abrir shell en contenedor específico"
    echo "  clean     - Limpiar contenedores, imágenes y volúmenes"
    echo "  migrate   - Ejecutar migraciones de base de datos"
    echo "  backup    - Crear backup de la base de datos"
    echo "  export    - Exportar proyecto completo para migración"
    echo "  test      - Ejecutar pruebas"
    echo "  status    - Ver estado de servicios"
    echo "  help      - Mostrar esta ayuda"
    echo ""
    echo "Ejemplos:"
    echo "  $0 start                    # Iniciar en desarrollo"
    echo "  $0 logs backend            # Ver logs del backend"
    echo "  $0 shell backend bash      # Shell del backend"
    echo "  $0 build --no-cache        # Reconstruir sin cache"
    echo "  $0 backup                  # Crear backup de datos"
    echo "  $0 export                  # Exportar para migración"
}

check_requirements() {
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}❌ Docker no encontrado. Instala Docker primero.${NC}"
        exit 1
    fi
    
    if ! docker compose version &> /dev/null; then
        echo -e "${RED}❌ Docker Compose no encontrado. Instala Docker Compose primero.${NC}"
        exit 1
    fi
    
    if [ ! -f "$ENV_FILE" ]; then
        echo -e "${YELLOW}⚠️  Archivo $ENV_FILE no encontrado. Copiando desde ejemplo...${NC}"
        cp .env.example "$ENV_FILE"
        echo -e "${GREEN}✅ Archivo $ENV_FILE creado. Revisa las variables de entorno.${NC}"
    fi
}

start_services() {
    echo -e "${GREEN}🚀 Iniciando servicios en modo desarrollo...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d
    
    echo -e "${GREEN}⏳ Esperando que los servicios estén listos...${NC}"
    sleep 10
    
    echo -e "${GREEN}🎉 Servicios iniciados:${NC}"
    echo "  Frontend: http://localhost:3000"
    echo "  Backend API: http://localhost:8000"
    echo "  API Docs: http://localhost:8000/docs"
    echo "  PostgreSQL: localhost:5432"
    
    echo -e "${YELLOW}📋 Para ver logs: $0 logs${NC}"
}

stop_services() {
    echo -e "${YELLOW}🛑 Deteniendo servicios...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" down
    echo -e "${GREEN}✅ Servicios detenidos${NC}"
}

restart_services() {
    echo -e "${YELLOW}🔄 Reiniciando servicios...${NC}"
    stop_services
    start_services
}

build_images() {
    echo -e "${GREEN}🔨 Construyendo imágenes...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" build "$@"
    echo -e "${GREEN}✅ Imágenes construidas${NC}"
}

show_logs() {
    if [ -n "$1" ]; then
        docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" logs -f "$1"
    else
        docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" logs -f
    fi
}

open_shell() {
    service=${1:-backend}
    shell_cmd=${2:-bash}
    
    echo -e "${GREEN}🐚 Abriendo shell en $service...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec "$service" "$shell_cmd"
}

clean_docker() {
    echo -e "${RED}🧹 Limpiando Docker (contenedores, imágenes, volúmenes)...${NC}"
    
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" down --volumes --remove-orphans
    
    echo "¿Eliminar también imágenes no utilizadas? (y/N)"
    read -r response
    if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
        docker system prune -af --volumes
        echo -e "${GREEN}✅ Limpieza completa realizada${NC}"
    else
        echo -e "${GREEN}✅ Contenedores y volúmenes limpiados${NC}"
    fi
}

run_migrations() {
    echo -e "${GREEN}📋 Ejecutando migraciones...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec backend python migrate_investigadores.py
    echo -e "${GREEN}✅ Migraciones completadas${NC}"
}

run_tests() {
    echo -e "${GREEN}🧪 Ejecutando pruebas...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec backend python -m pytest tests/
    echo -e "${GREEN}✅ Pruebas completadas${NC}"
}

# Función para backup de datos
backup_data() {
    echo -e "${GREEN}📦 Creando backup de datos...${NC}"
    
    # Crear directorio de backups si no existe
    mkdir -p backups
    
    # Generar timestamp
    TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
    BACKUP_FILE="backups/backup_${TIMESTAMP}.sql"
    
    # Backup de PostgreSQL
    echo "Creando backup de PostgreSQL..."
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres pg_dump -U postgres -d credentials_db_dev > "$BACKUP_FILE"
    
    # Comprimir backup
    gzip "$BACKUP_FILE"
    
    echo -e "${GREEN}✅ Backup creado: ${BACKUP_FILE}.gz${NC}"
    echo -e "${YELLOW}📁 Tamaño: $(du -h ${BACKUP_FILE}.gz | cut -f1)${NC}"
}

# Función para exportar proyecto completo
export_project() {
    echo -e "${GREEN}📦 Exportando proyecto para migración...${NC}"
    
    # Crear directorio de exportación
    TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
    EXPORT_DIR="export_${TIMESTAMP}"
    mkdir -p "$EXPORT_DIR"
    
    # Listar archivos esenciales para migración
    FILES_TO_COPY=(
        "docker-compose.yml"
        "docker-compose.dev.yml"  
        ".env.example"
        "prod.sh"
        "dev.sh"
        "backend/"
        "frontend/"
        "nginx/"
        "DOCKER.md"
        "README.md"
    )
    
    echo "Copiando archivos del proyecto..."
    for file in "${FILES_TO_COPY[@]}"; do
        if [[ -e "$file" ]]; then
            cp -r "$file" "$EXPORT_DIR/"
            echo "✓ $file"
        fi
    done
    
    # Crear backup de datos
    echo "Creando backup de datos..."
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres pg_dump -U postgres -d credentials_db_dev > "$EXPORT_DIR/database_backup.sql"
    
    # Crear archivo de instrucciones
    cat > "$EXPORT_DIR/MIGRATION_GUIDE.md" << 'EOF'
# 🚀 GUÍA DE MIGRACIÓN - DApp Credenciales Verificables

## Prerrequisitos en servidor destino
```bash
# Instalar Docker y Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Instalar Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.24.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

## Pasos de migración

### 1. Transferir archivos
```bash
# Subir proyecto al servidor
rsync -avz --progress ./ user@servidor:/path/to/dapp/
```

### 2. Configurar entorno
```bash
cd /path/to/dapp
cp .env.example .env
# Editar .env con configuración del servidor
```

### 3. Restaurar base de datos
```bash
# Iniciar solo PostgreSQL
docker compose up postgres -d

# Esperar que esté listo
sleep 30

# Restaurar datos
docker compose exec -T postgres psql -U postgres -d postgres -c "CREATE DATABASE credentials_db;"
docker compose exec -T postgres psql -U postgres -d credentials_db < database_backup.sql
```

### 4. Iniciar en producción
```bash
./prod.sh build
./prod.sh start
```

### 5. Verificar servicios
```bash
./prod.sh status
curl http://localhost/api/health
```
EOF
    
    # Comprimir exportación
    tar -czf "${EXPORT_DIR}.tar.gz" "$EXPORT_DIR"
    rm -rf "$EXPORT_DIR"
    
    echo -e "${GREEN}✅ Proyecto exportado: ${EXPORT_DIR}.tar.gz${NC}"
    echo -e "${YELLOW}📁 Total: $(du -h ${EXPORT_DIR}.tar.gz | cut -f1)${NC}"
    echo -e "${BLUE}📋 Incluye: Código + Configuración + Datos + Guía${NC}"
}

show_status() {
    echo -e "${GREEN}📊 Estado de servicios:${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" ps
    
    echo ""
    echo -e "${GREEN}💾 Uso de volúmenes:${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec postgres psql -U postgres -d credentials_db_dev -c "SELECT pg_size_pretty(pg_database_size('credentials_db_dev')) as database_size;"
}

# Función principal
main() {
    check_requirements
    
    case "${1:-help}" in
        start)
            start_services
            ;;
        stop)
            stop_services
            ;;
        restart)
            restart_services
            ;;
        build)
            shift
            build_images "$@"
            ;;
        logs)
            show_logs "$2"
            ;;
        shell)
            open_shell "$2" "$3"
            ;;
        clean)
            clean_docker
            ;;
        migrate)
            run_migrations
            ;;
        backup)
            backup_data
            ;;
        export)
            export_project
            ;;
        test)
            run_tests
            ;;
        status)
            show_status
            ;;
        help|--help|-h)
            show_help
            ;;
        *)
            echo -e "${RED}❌ Comando desconocido: $1${NC}"
            show_help
            exit 1
            ;;
    esac
}

# Ejecutar función principal
main "$@"