from sqlalchemy import create_engine, Column, Integer, String, Boolean, DateTime, Text, BigInteger, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.sql import func
import os
from dotenv import load_dotenv

load_dotenv()

# URL de la base de datos PostgreSQL
DATABASE_URL = os.getenv(
    "DATABASE_URL", 
    "postgresql://postgres:postgres@localhost:5432/credentials_db"
)

# Crear engine de SQLAlchemy
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

class Credential(Base):
    __tablename__ = "credentials"

    id = Column(Integer, primary_key=True, index=True)
    blockchain_id = Column(Integer, unique=True, index=True)  # ID del blockchain
    credential_hash = Column(String(66), unique=True, index=True)  # Hash de la credencial
    recipient = Column(String(42), index=True)  # Dirección del receptor
    issuer = Column(String(42), index=True)  # Dirección del emisor
    credential_type = Column(String(100), index=True)
    title = Column(String(255))
    description = Column(Text)
    pdf_url = Column(String(500))
    issued_at = Column(BigInteger)  # Timestamp del blockchain
    expires_at = Column(BigInteger)  # Timestamp de expiración
    is_revoked = Column(Boolean, default=False)
    revoked_at = Column(DateTime, nullable=True)
    revoke_reason = Column(Text, nullable=True)
    
    # Metadata local
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    sync_status = Column(String(20), default="synced")  # synced, pending, failed
    
class Issuer(Base):
    __tablename__ = "issuers"

    address = Column(String(42), primary_key=True, index=True)
    name = Column(String(255))
    department = Column(String(255))
    position = Column(String(255))
    is_authorized = Column(Boolean, default=False)
    
    # Metadata local
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    credentials_issued = Column(Integer, default=0)  # Cache del conteo
    
class ValidationLog(Base):
    __tablename__ = "validation_logs"

    id = Column(Integer, primary_key=True, index=True)
    credential_id = Column(Integer, index=True)
    validator_ip = Column(String(45))  # IPv4/IPv6
    is_valid = Column(Boolean)
    validated_at = Column(DateTime, server_default=func.now())
    user_agent = Column(Text, nullable=True)
    
class SearchLog(Base):
    __tablename__ = "search_logs"

    id = Column(Integer, primary_key=True, index=True)
    search_query = Column(String(500))
    search_type = Column(String(50))  # credential, issuer, recipient
    results_count = Column(Integer, default=0)
    user_ip = Column(String(45))
    searched_at = Column(DateTime, server_default=func.now())

class Investigador(Base):
    __tablename__ = "investigadores"

    id = Column(String(36), primary_key=True, index=True)  # UUID
    username = Column(String(100), unique=True, index=True)
    full_name = Column(String(255), index=True)
    email = Column(String(255), default="")
    role = Column(String(50), index=True)  # admin, researcher
    avatar_url = Column(String(500), default="")
    projects = Column(JSON)  # Array de strings
    phone = Column(String(50), default="")
    linkedin_url = Column(String(500), default="")
    wallet_address = Column(String(42), default="")  # Vacío como solicitado
    
    # Metadata
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

# Función para obtener sesión de base de datos
def get_db() -> Session:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Crear todas las tablas
def create_tables():
    Base.metadata.create_all(bind=engine)

# Función para verificar conexión
def check_db_connection():
    try:
        from sqlalchemy import text
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
        return True
    except Exception as e:
        print(f"❌ Error de conexión a PostgreSQL: {e}")
        return False