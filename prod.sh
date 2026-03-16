#!/bin/bash
# Script para producción con Docker Compose
# Uso: ./prod.sh [comando]

set -e

# Colores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Variables
ENV_FILE=".env"
COMPOSE_FILE="docker-compose.yml"
BACKUP_DIR="./backups"

show_help() {
    echo "🐳 Docker Production Helper para DApp Credenciales Verificables"
    echo ""
    echo "Uso: $0 [comando]"
    echo ""
    echo "Comandos disponibles:"
    echo "  deploy    - Desplegar en producción (pull + build + up)"
    echo "  start     - Iniciar todos los servicios"
    echo "  stop      - Detener todos los servicios"
    echo "  restart   - Reiniciar servicios específicos o todos"
    echo "  update    - Actualizar imágenes y servicios"
    echo "  backup    - Hacer backup de base de datos"
    echo "  restore   - Restaurar backup de base de datos"
    echo "  logs      - Ver logs (con rotación)"
    echo "  monitor   - Monitorear estado de servicios"
    echo "  scale     - Escalar servicios"
    echo "  ssl       - Configurar certificados SSL"
    echo "  cleanup   - Limpiar logs y datos antiguos"
    echo "  health    - Verificar salud de servicios"
    echo "  help      - Mostrar esta ayuda"
    echo ""
    echo "Ejemplos:"
    echo "  $0 deploy                 # Desplegar completo"
    echo "  $0 backup                 # Backup de DB"
    echo "  $0 scale backend=3        # Escalar backend a 3 instancias"
    echo "  $0 logs backend --tail=50 # Últimas 50 líneas del backend"
}

check_production_requirements() {
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}❌ Docker no encontrado. Instala Docker primero.${NC}"
        exit 1
    fi
    
    if ! command -v docker compose &> /dev/null; then
        echo -e "${RED}❌ Docker Compose no encontrado. Instala Docker Compose primero.${NC}"
        exit 1
    fi
    
    if [ ! -f "$ENV_FILE" ]; then
        echo -e "${RED}❌ Archivo $ENV_FILE no encontrado para producción.${NC}"
        echo -e "${YELLOW}Copia .env.example como $ENV_FILE y configura las variables de producción.${NC}"
        exit 1
    fi
    
    # Verificar variables críticas de producción
    if grep -q "your_secure_password_here\|change-this" "$ENV_FILE"; then
        echo -e "${RED}❌ Detectadas variables de ejemplo en $ENV_FILE${NC}"
        echo -e "${YELLOW}Por favor configura valores seguros para producción.${NC}"
        exit 1
    fi
    
    # Crear directorio de backups si no existe
    mkdir -p "$BACKUP_DIR"
}

deploy_production() {
    echo -e "${BLUE}🚀 Iniciando despliegue en producción...${NC}"
    
    # Pull de imágenes base
    echo -e "${GREEN}📥 Actualizando imágenes base...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" pull
    
    # Build de imágenes personalizadas
    echo -e "${GREEN}🔨 Construyendo imágenes...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" build --no-cache
    
    # Backup antes del despliegue
    create_backup
    
    # Deploy con rolling update
    echo -e "${GREEN}📦 Desplegando servicios...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d --remove-orphans
    
    # Verificar salud
    sleep 30
    check_health
    
    echo -e "${GREEN}✅ Despliegue completado${NC}"
    show_endpoints
}

start_services() {
    echo -e "${GREEN}⚡ Iniciando servicios de producción...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d
    
    echo -e "${GREEN}⏳ Esperando servicios...${NC}"
    sleep 20
    
    check_health
    show_endpoints
}

stop_services() {
    echo -e "${YELLOW}⏹️  Deteniendo servicios...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" down
    echo -e "${GREEN}✅ Servicios detenidos${NC}"
}

restart_services() {
    service=${1:-""}
    if [ -n "$service" ]; then
        echo -e "${YELLOW}🔄 Reiniciando servicio: $service${NC}"
        docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" restart "$service"
    else
        echo -e "${YELLOW}🔄 Reiniciando todos los servicios...${NC}"
        docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" restart
    fi
}

update_services() {
    echo -e "${BLUE}🔄 Actualizando servicios...${NC}"
    
    # Backup preventivo
    create_backup
    
    # Pull y rebuild
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" pull
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" build --no-cache
    
    # Rolling restart
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d --force-recreate
    
    echo -e "${GREEN}✅ Servicios actualizados${NC}"
}

create_backup() {
    timestamp=$(date +%Y%m%d_%H%M%S)
    backup_file="$BACKUP_DIR/credentials_db_backup_$timestamp.sql"
    
    echo -e "${BLUE}💾 Creando backup de base de datos...${NC}"
    
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres \
        pg_dump -U postgres -d credentials_db > "$backup_file"
    
    if [ $? -eq 0 ]; then
        # Comprimir backup
        gzip "$backup_file"
        echo -e "${GREEN}✅ Backup creado: ${backup_file}.gz${NC}"
        
        # Mantener solo los últimos 10 backups
        ls -t "$BACKUP_DIR"/credentials_db_backup_*.sql.gz | tail -n +11 | xargs -r rm
    else
        echo -e "${RED}❌ Error creando backup${NC}"
        exit 1
    fi
}

restore_backup() {
    backup_file="$1"
    
    if [ -z "$backup_file" ]; then
        echo -e "${YELLOW}📋 Backups disponibles:${NC}"
        ls -la "$BACKUP_DIR"/*.sql.gz 2>/dev/null || echo "No hay backups disponibles"
        return
    fi
    
    if [ ! -f "$backup_file" ]; then
        echo -e "${RED}❌ Archivo de backup no encontrado: $backup_file${NC}"
        exit 1
    fi
    
    echo -e "${RED}⚠️  ADVERTENCIA: Esto sobrescribirá la base de datos actual.${NC}"
    echo "¿Continuar? (y/N)"
    read -r response
    if [[ ! "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
        echo "Restauración cancelada"
        return
    fi
    
    echo -e "${BLUE}📥 Restaurando backup...${NC}"
    
    # Descomprimir si es necesario
    if [[ "$backup_file" == *.gz ]]; then
        gunzip -c "$backup_file" | docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres \
            psql -U postgres -d credentials_db
    else
        docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres \
            psql -U postgres -d credentials_db < "$backup_file"
    fi
    
    echo -e "${GREEN}✅ Backup restaurado${NC}"
}

show_logs() {
    service=${1:-""}
    shift
    extra_args="$@"
    
    if [ -n "$service" ]; then
        docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" logs -f $extra_args "$service"
    else
        docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" logs -f $extra_args
    fi
}

monitor_services() {
    echo -e "${BLUE}📊 Monitor de servicios (Ctrl+C para salir)${NC}"
    
    while true; do
        clear
        echo "=== $(date) ==="
        echo ""
        
        # Estado de contenedores
        echo -e "${GREEN}🐳 Estado de contenedores:${NC}"
        docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" ps
        echo ""
        
        # Uso de recursos
        echo -e "${GREEN}💻 Uso de recursos:${NC}"
        docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}"
        echo ""
        
        # Health checks
        echo -e "${GREEN}🏥 Estado de salud:${NC}"
        check_health
        
        sleep 30
    done
}

scale_services() {
    if [ -z "$1" ]; then
        echo -e "${RED}❌ Especifica el servicio a escalar: servicio=cantidad${NC}"
        echo "Ejemplo: $0 scale backend=3"
        exit 1
    fi
    
    echo -e "${BLUE}⚖️  Escalando servicios...${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d --scale "$1"
    
    echo -e "${GREEN}✅ Servicios escalados${NC}"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" ps
}

setup_ssl() {
    ssl_dir="./nginx/ssl"
    
    echo -e "${BLUE}🔒 Configurando SSL...${NC}"
    echo "¿Usar certificados existentes? (y) o generar autofirmados? (N)"
    read -r response
    
    if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
        echo "Coloca tus certificados en:"
        echo "  - $ssl_dir/server.crt"
        echo "  - $ssl_dir/server.key"
    else
        echo -e "${YELLOW}Generando certificados autofirmados...${NC}"
        openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
            -keyout "$ssl_dir/server.key" \
            -out "$ssl_dir/server.crt" \
            -subj "/C=PE/ST=Lima/L=Lima/O=TechLab/CN=localhost"
        
        echo -e "${GREEN}✅ Certificados autofirmados generados${NC}"
        echo -e "${YELLOW}⚠️  Solo para desarrollo. Usa certificados válidos en producción.${NC}"
    fi
}

cleanup_old_data() {
    echo -e "${BLUE}🧹 Limpiando datos antiguos...${NC}"
    
    # Limpiar logs antiguos
    find ./logs -name "*.log" -mtime +7 -delete 2>/dev/null || true
    
    # Limpiar backups antiguos (mantener 30 días)
    find "$BACKUP_DIR" -name "*.sql.gz" -mtime +30 -delete 2>/dev/null || true
    
    # Limpiar Docker
    docker system prune -f
    
    echo -e "${GREEN}✅ Limpieza completada${NC}"
}

check_health() {
    echo -e "${GREEN}🏥 Verificando salud de servicios:${NC}"
    
    services=("postgres" "redis" "backend" "frontend" "nginx")
    
    for service in "${services[@]}"; do
        if docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" ps "$service" | grep -q "(healthy)"; then
            echo -e "  ✅ $service: Saludable"
        elif docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" ps "$service" | grep -q "Up"; then
            echo -e "  🟡 $service: Ejecutándose (sin health check)"
        else
            echo -e "  ❌ $service: No disponible"
        fi
    done
}

show_endpoints() {
    http_port="${HTTP_PORT:-80}"
    pg_port="${POSTGRES_PORT:-5432}"
    host="${PUBLIC_HOST:-localhost}"
    internal_ip="$(hostname -I 2>/dev/null | awk '{print $1}')"

    if [ "$http_port" = "80" ]; then
        base_url="http://${host}"
    else
        base_url="http://${host}:${http_port}"
    fi

    echo -e "${GREEN}🌐 Servicios disponibles:${NC}"
    echo "  🌍 Frontend: ${base_url}"
    echo "  🔧 API: ${base_url}/api"
    echo "  📚 API Docs: ${base_url}/docs"
    echo "  💾 PostgreSQL: ${host}:${pg_port}"

    # Si no se define PUBLIC_HOST, muestra también una ruta alternativa por IP local.
    if [ -z "${PUBLIC_HOST:-}" ] && [ -n "$internal_ip" ] && [ "$internal_ip" != "127.0.0.1" ] && [ "$internal_ip" != "$host" ]; then
        if [ "$http_port" = "80" ]; then
            internal_base_url="http://${internal_ip}"
        else
            internal_base_url="http://${internal_ip}:${http_port}"
        fi

        echo "  🔁 Alternativo (IP local): ${internal_base_url}"
    fi
}

# Función principal
main() {
    check_production_requirements
    
    case "${1:-help}" in
        deploy)
            deploy_production
            ;;
        start)
            start_services
            ;;
        stop)
            stop_services
            ;;
        restart)
            restart_services "$2"
            ;;
        update)
            update_services
            ;;
        backup)
            create_backup
            ;;
        restore)
            restore_backup "$2"
            ;;
        logs)
            shift
            show_logs "$@"
            ;;
        monitor)
            monitor_services
            ;;
        scale)
            scale_services "$2"
            ;;
        ssl)
            setup_ssl
            ;;
        cleanup)
            cleanup_old_data
            ;;
        health)
            check_health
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