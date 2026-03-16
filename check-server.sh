#!/usr/bin/env bash

set -u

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
if command -v ss >/dev/null 2>&1; then
    ss -tulpen | grep -E ':80 |:443 |:3000 |:8000 |:5432 |:6379 ' || echo "Sin conflictos detectados"
elif command -v netstat >/dev/null 2>&1; then
    netstat -tulpen | grep -E ':80 |:443 |:3000 |:8000 |:5432 |:6379 ' || echo "Sin conflictos detectados"
else
    echo "No se encontro 'ss' ni 'netstat' para revisar puertos"
fi
echo ""

echo "=== Veredicto rapido ==="
RAM_MB=$(free -m | awk '/^Mem:/ {print $2}')
DISK_GB=$(df / | awk 'NR==2 {print int($4/1024/1024)}')

echo "RAM: ${RAM_MB}MB | Disco libre: ${DISK_GB}GB"

if [ "$RAM_MB" -ge 1024 ] && [ "$DISK_GB" -ge 2 ]; then
    echo "OK: servidor funcional para despliegue"
else
    echo "NO OK: ampliar RAM o disco antes de desplegar"
fi
