#!/usr/bin/env python3
"""
Script de migración para importar investigadores desde JSON a PostgreSQL

Este script lee el archivo frontend/public/investigadores.json y migra todos los
investigadores a la base de datos PostgreSQL, estableciendo el wallet_address
como vacío según las especificaciones.

Uso:
    python backend/migrate_investigadores.py
"""

import json
import os
import sys
sys.path.append(os.path.dirname(__file__))

from database import SessionLocal, create_tables, check_db_connection, Investigador
from database_service import DatabaseService
from datetime import datetime

def load_json_data():
    """Cargar datos desde el archivo JSON"""
    try:
        # Buscar primero en el directorio backend (contenedor)
        json_path = os.path.join(
            os.path.dirname(__file__), 
            "investigadores.json"
        )
        
        # Si no existe, buscar en la ubicación original
        if not os.path.exists(json_path):
            json_path = os.path.join(
                os.path.dirname(__file__), 
                "../frontend/public/investigadores.json"
            )
        
        with open(json_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        return data.get("usuarios", [])
    except Exception as e:
        print(f"❌ Error cargando archivo JSON: {e}")
        return []

def migrate_investigadores():
    """Migrar investigadores desde JSON a PostgreSQL"""
    print("🚀 Iniciando migración de investigadores...")
    
    # Verificar conexión a la base de datos
    if not check_db_connection():
        print("❌ No se puede conectar a PostgreSQL")
        return False
    
    # Crear tablas si no existen
    create_tables()
    
    # Cargar datos del JSON
    usuarios = load_json_data()
    if not usuarios:
        print("❌ No se encontraron datos para migrar")
        return False
    
    print(f"📂 Cargados {len(usuarios)} investigadores del JSON")
    
    # Inicializar servicio de base de datos
    db_service = DatabaseService(None)  # No necesitamos blockchain_config para esto
    db = SessionLocal()
    
    try:
        migrated_count = 0
        updated_count = 0
        skipped_count = 0
        
        for usuario in usuarios:
            try:
                # Verificar si ya existe
                existing = db_service.get_investigador_by_id(db, usuario["id"])
                
                # Preparar datos con wallet_address vacío
                investigador_data = {
                    "id": usuario["id"],
                    "username": usuario["username"],
                    "full_name": usuario["full_name"],
                    "email": usuario.get("email", ""),
                    "role": usuario["role"],
                    "avatar_url": usuario.get("avatar_url", ""),
                    "projects": usuario.get("projects", []),
                    "phone": usuario.get("phone", ""),
                    "linkedin_url": usuario.get("linkedin_url", ""),
                    # wallet_address se establece como vacío en create_investigador
                }
                
                if existing:
                    # Actualizar investigador existente
                    updated = db_service.update_investigador(
                        db, usuario["id"], investigador_data
                    )
                    if updated:
                        updated_count += 1
                        print(f"✅ Actualizado: {usuario['username']}")
                    else:
                        skipped_count += 1
                        print(f"⚠️  Error actualizando: {usuario['username']}")
                else:
                    # Crear nuevo investigador
                    new_investigador = db_service.create_investigador(db, investigador_data)
                    if new_investigador:
                        migrated_count += 1
                        print(f"✨ Migrado: {usuario['username']}")
                    else:
                        skipped_count += 1
                        print(f"⚠️  Error migrando: {usuario['username']}")
                        
            except Exception as e:
                skipped_count += 1
                print(f"❌ Error procesando {usuario.get('username', 'unknown')}: {e}")
                continue
        
        # Resumen de la migración
        print("\n📊 Resumen de migración:")
        print(f"   ✨ Nuevos investigadores: {migrated_count}")
        print(f"   ✅ Investigadores actualizados: {updated_count}")
        print(f"   ⚠️  Investigadores omitidos: {skipped_count}")
        print(f"   📋 Total procesados: {migrated_count + updated_count + skipped_count}")
        
        return migrated_count > 0 or updated_count > 0
        
    except Exception as e:
        print(f"❌ Error durante la migración: {e}")
        return False
    finally:
        db.close()

def verify_migration():
    """Verificar que la migración fue exitosa"""
    print("\n🔍 Verificando migración...")
    
    db_service = DatabaseService(None)
    db = SessionLocal()
    
    try:
        investigadores = db_service.get_all_investigadores(db)
        print(f"✅ Investigadores en PostgreSQL: {len(investigadores)}")
        
        # Verificar que todos tienen wallet_address vacío
        empty_wallets = sum(1 for inv in investigadores if not inv.wallet_address)
        print(f"✅ Investigadores con wallet_address vacío: {empty_wallets}/{len(investigadores)}")
        
        # Mostrar algunos ejemplos
        if investigadores:
            print(f"\n📋 Ejemplos migrados:")
            for inv in investigadores[:3]:
                print(f"   - {inv.username}: {inv.full_name} ({inv.role})")
        
        return True
    except Exception as e:
        print(f"❌ Error verificando migración: {e}")
        return False
    finally:
        db.close()

if __name__ == "__main__":
    print("=" * 60)
    print("📦 MIGRACIÓN DE INVESTIGADORES A POSTGRESQL")
    print("=" * 60)
    
    success = migrate_investigadores()
    
    if success:
        verify_migration()
        print("\n✅ ¡Migración completada exitosamente!")
        print("\n📝 Próximos pasos:")
        print("   1. Actualiza el frontend para usar la API REST")
        print("   2. Prueba los endpoints /investigadores")
        print("   3. El endpoint /investigadores.json mantiene compatibilidad")
    else:
        print("\n❌ Error durante la migración")
        sys.exit(1)