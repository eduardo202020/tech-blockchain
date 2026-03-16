from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import json
import os
from datetime import datetime
import asyncio
import logging
from web3 import Web3
from dotenv import load_dotenv
from sqlalchemy.orm import Session

# Importar módulos de base de datos
from database import get_db, create_tables, check_db_connection, Credential, Issuer
from database_service import DatabaseService

# Cargar variables de entorno
load_dotenv()
load_dotenv(".env.local")

# Configurar logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Credenciales Verificables API",
    description="API para interactuar con el sistema de credenciales verificables en blockchain",
    version="1.0.0"
)

# Inicializar base de datos al arrancar
@app.on_event("startup")
async def startup_event():
    """Configuración al iniciar la aplicación"""
    logger.info("🚀 Iniciando aplicaci\u00f3n...")
    
    # Verificar conexi\u00f3n a PostgreSQL
    if check_db_connection():
        logger.info("✅ Conexi\u00f3n a PostgreSQL establecida")
        # Crear tablas si no existen
        create_tables()
        logger.info("📋 Tablas de base de datos verificadas")
    else:
        logger.warning("⚠️  No se pudo conectar a PostgreSQL")
    
    # Sincronizar datos iniciales
    if blockchain_config and blockchain_config.contract:
        logger.info("🔄 Iniciando sincronización con blockchain...")
        try:
            from database import SessionLocal
            db = SessionLocal()
            db_service = DatabaseService(blockchain_config)
            
            # Sincronización inicial (en background)
            credentials_synced = db_service.sync_all_credentials(db)
            issuers_synced = db_service.sync_all_issuers(db)
            
            logger.info(f"📊 Sincronizados: {credentials_synced} credenciales, {issuers_synced} emisores")
            db.close()
        except Exception as e:
            logger.error(f"❌ Error en sincronizaci\u00f3n inicial: {e}")

# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3001",  # Frontend en desarrollo
        "http://localhost:3000",  # Alt frontend port
        "https://*.vercel.app",   # Vercel deployments
        "*"  # Solo para desarrollo, restringir en producción
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Modelos Pydantic
class CredentialCreate(BaseModel):
    recipient: str
    credentialType: str
    title: str
    description: str
    pdfUrl: Optional[str] = ""
    credentialHash: str
    expiresAt: int

class IssuerCreate(BaseModel):
    issuer: str
    name: str
    department: str
    position: str

class CredentialRevoke(BaseModel):
    credentialId: int
    reason: str

class ContractInfo(BaseModel):
    contractAddress: str
    network: str
    chainId: int
    rpcUrl: str

class CredentialResponse(BaseModel):
    id: int
    blockchain_id: int
    credential_hash: str
    recipient: str
    issuer: str
    credential_type: str
    title: str
    description: str
    pdf_url: Optional[str] = ""
    issued_at: int
    expires_at: int
    is_revoked: bool
    created_at: datetime
    updated_at: datetime
    sync_status: str

class SearchCredentialsRequest(BaseModel):
    search_query: Optional[str] = None
    credential_type: Optional[str] = None
    recipient: Optional[str] = None
    issuer: Optional[str] = None
    is_revoked: Optional[bool] = None
    limit: int = 100
    offset: int = 0

class AnalyticsResponse(BaseModel):
    total_credentials: int
    active_credentials: int
    revoked_credentials: int
    total_issuers: int
    total_validations: int

class InvestigadorCreate(BaseModel):
    id: str
    username: str
    full_name: str
    email: str = ""
    role: str
    avatar_url: str = ""
    projects: List[str] = []
    phone: str = ""
    linkedin_url: str = ""
    wallet_address: str = ""

class InvestigadorUpdate(BaseModel):
    username: Optional[str] = None
    full_name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    avatar_url: Optional[str] = None
    projects: Optional[List[str]] = None
    phone: Optional[str] = None
    linkedin_url: Optional[str] = None
    wallet_address: Optional[str] = None


class InvestigadorWalletUpdate(BaseModel):
    wallet_address: str


def normalize_wallet_address(wallet_address: Optional[str], allow_empty: bool = True) -> str:
    raw_address = (wallet_address or "").strip()

    if not raw_address:
        if allow_empty:
            return ""
        raise HTTPException(status_code=400, detail="wallet_address es obligatorio")

    lowered_address = raw_address.lower()
    if not Web3.is_address(lowered_address):
        raise HTTPException(status_code=400, detail="wallet_address no es una direccion Ethereum valida")

    return Web3.to_checksum_address(lowered_address)

class InvestigadorResponse(BaseModel):
    id: str
    username: str
    full_name: str
    email: str
    role: str
    avatar_url: str
    projects: List[str]
    phone: str
    linkedin_url: str
    wallet_address: str
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class AdminAccessResponse(BaseModel):
    wallet_address: str
    found_investigador: bool
    username: Optional[str] = None
    full_name: Optional[str] = None
    role: Optional[str] = None
    is_admin_role: bool
    is_authorized_issuer: bool
    can_access_admin: bool

# Configuración de blockchain
class BlockchainConfig:
    def __init__(self):
        self.rpc_url = os.getenv("BLOCKCHAIN_RPC_URL") or os.getenv("NEXT_PUBLIC_RPC_URL")
        self.chain_id = int(os.getenv("BLOCKCHAIN_CHAIN_ID") or os.getenv("NEXT_PUBLIC_CHAIN_ID", "99911155111"))
        self.private_key = os.getenv("DEPLOYER_PRIVATE_KEY")
        
        if not self.rpc_url:
            raise ValueError("BLOCKCHAIN_RPC_URL/NEXT_PUBLIC_RPC_URL no configurada")
            
        # Inicializar Web3
        self.web3 = Web3(Web3.HTTPProvider(self.rpc_url))
        
        if not self.web3.is_connected():
            raise ConnectionError(f"No se pudo conectar a la red: {self.rpc_url}")
            
        # Cargar información del contrato
        self.load_contract_info()
    
    def load_contract_info(self):
        """Cargar información del contrato desde deployments"""
        try:
            candidate_paths = [
                "/deployments/VerifiableCredentials.json",
                "../smart-contracts/deployments/VerifiableCredentials.json",
                "./deployments/VerifiableCredentials.json",
            ]

            deployment_path = next((p for p in candidate_paths if os.path.exists(p)), None)

            if not deployment_path:
                print("❌ No se encontró archivo de deployment")
                self.contract = None
                return

            with open(deployment_path, 'r') as f:
                deployment_data = json.load(f)

            self.contract_address = deployment_data.get("contractAddress")
            self.contract_abi = deployment_data.get("abi")

            if not self.contract_abi:
                artifact_candidates = [
                    "/artifacts/contracts/VerifiableCredentials.sol/VerifiableCredentials.json",
                    "../frontend/artifacts/contracts/VerifiableCredentials.sol/VerifiableCredentials.json",
                ]
                artifact_path = next((p for p in artifact_candidates if os.path.exists(p)), None)
                if artifact_path:
                    with open(artifact_path, 'r') as f:
                        artifact_data = json.load(f)
                    self.contract_abi = artifact_data.get("abi")

            if self.contract_address and self.contract_abi:
                self.contract = self.web3.eth.contract(
                    address=self.contract_address,
                    abi=self.contract_abi
                )
                print(f"✅ Contrato cargado: {self.contract_address}")
            else:
                print("❌ No se encontró información válida del contrato")
                self.contract = None
                
        except Exception as e:
            print(f"❌ Error cargando contrato: {e}")
            self.contract = None

# Inicializar configuración
try:
    blockchain_config = BlockchainConfig()
except Exception as e:
    print(f"❌ Error inicializando blockchain: {e}")
    blockchain_config = None

# Rutas de la API
@app.get("/")
async def root():
    return {
        "message": "API de Credenciales Verificables",
        "version": "1.0.0",
        "status": "active",
        "blockchain_connected": blockchain_config is not None and blockchain_config.contract is not None
    }

@app.get("/health")
async def health_check(db: Session = Depends(get_db)):
    health_status = {
        "api": "healthy",
        "database": "disconnected",
        "blockchain": "disconnected",
        "contract": "not_loaded",
        "timestamp": datetime.now().isoformat()
    }
    
    # Verificar PostgreSQL
    try:
        db.execute("SELECT 1")
        health_status["database"] = "connected"
        
        # Obtener conteos básicos
        credential_count = db.query(Credential).count()
        issuer_count = db.query(Issuer).count()
        health_status["db_stats"] = {
            "credentials": credential_count,
            "issuers": issuer_count
        }
        
    except Exception as e:
        health_status["database"] = "error"
        health_status["db_error"] = str(e)
    
    if blockchain_config:
        try:
            # Verificar conexión a blockchain
            latest_block = blockchain_config.web3.eth.get_block('latest')
            health_status["blockchain"] = "connected"
            health_status["latest_block"] = latest_block.number
            
            # Verificar contrato
            if blockchain_config.contract:
                owner = blockchain_config.contract.functions.owner().call()
                health_status["contract"] = "loaded"
                health_status["contract_owner"] = owner
                
        except Exception as e:
            health_status["blockchain_error"] = str(e)
    
    return health_status

# ============= NUEVOS ENDPOINTS CON POSTGRESQL =============

@app.get("/sync/credentials")
async def sync_credentials_from_blockchain(db: Session = Depends(get_db)):
    """Sincronizar todas las credenciales desde el blockchain a PostgreSQL"""
    if not blockchain_config or not blockchain_config.contract:
        raise HTTPException(status_code=503, detail="Blockchain no disponible")
    
    try:
        db_service = DatabaseService(blockchain_config)
        credentials_synced = db_service.sync_all_credentials(db)
        issuers_synced = db_service.sync_all_issuers(db)
        
        return {
            "message": "Sincronización completada",
            "credentials_synced": credentials_synced,
            "issuers_synced": issuers_synced,
            "synced_at": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en sincronización: {str(e)}")

@app.post("/credentials/search")
async def search_credentials_advanced(
    search_request: SearchCredentialsRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    """Búsqueda avanzada de credenciales en base de datos"""
    try:
        db_service = DatabaseService(blockchain_config)
        
        # Realizar búsqueda
        results = db_service.search_credentials(
            db=db,
            search_query=search_request.search_query,
            credential_type=search_request.credential_type,
            recipient=search_request.recipient,
            issuer=search_request.issuer,
            is_revoked=search_request.is_revoked,
            limit=search_request.limit,
            offset=search_request.offset
        )
        
        # Log de búsqueda
        client_ip = request.client.host if request.client else "unknown"
        db_service.log_search(
            db=db,
            search_query=search_request.search_query or "",
            search_type="credentials",
            results_count=len(results),
            user_ip=client_ip
        )
        
        # Convertir a formato de respuesta
        credential_responses = []
        for cred in results:
            credential_responses.append(CredentialResponse(
                id=cred.id,
                blockchain_id=cred.blockchain_id,
                credential_hash=cred.credential_hash,
                recipient=cred.recipient,
                issuer=cred.issuer,
                credential_type=cred.credential_type,
                title=cred.title,
                description=cred.description,
                pdf_url=cred.pdf_url,
                issued_at=cred.issued_at,
                expires_at=cred.expires_at,
                is_revoked=cred.is_revoked,
                created_at=cred.created_at,
                updated_at=cred.updated_at,
                sync_status=cred.sync_status
            ))
        
        return {
            "results": credential_responses,
            "total": len(credential_responses),
            "search_params": search_request.dict(),
            "searched_at": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en búsqueda: {str(e)}")

@app.get("/analytics", response_model=AnalyticsResponse)
async def get_analytics_dashboard(db: Session = Depends(get_db)):
    """Obtener analytics combinando datos de DB y blockchain"""
    try:
        db_service = DatabaseService(blockchain_config)
        
        # Analytics de base de datos
        db_analytics = db_service.get_analytics(db)
        
        # Status de servicios
        db_status = "connected" if check_db_connection() else "disconnected"
        blockchain_status = "connected" if (blockchain_config and blockchain_config.contract) else "disconnected"
        
        return AnalyticsResponse(
            total_credentials=db_analytics["total_credentials"],
            active_credentials=db_analytics["active_credentials"],
            revoked_credentials=db_analytics["revoked_credentials"],
            total_issuers=db_analytics["total_issuers"],
            total_validations=db_analytics["total_validations"],
            db_status=db_status,
            blockchain_status=blockchain_status
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error obteniendo analytics: {str(e)}")

@app.get("/credentials/db/{credential_id}")
async def get_credential_from_db(credential_id: int, db: Session = Depends(get_db)):
    """Obtener credencial desde PostgreSQL con sincronización automática"""
    try:
        db_service = DatabaseService(blockchain_config)
        
        # Obtener credencial con cache inteligente
        credential = db_service.get_credential_with_cache(db, credential_id)
        
        if not credential:
            raise HTTPException(status_code=404, detail="Credencial no encontrada")
        
        return CredentialResponse(
            id=credential.id,
            blockchain_id=credential.blockchain_id,
            credential_hash=credential.credential_hash,
            recipient=credential.recipient,
            issuer=credential.issuer,
            credential_type=credential.credential_type,
            title=credential.title,
            description=credential.description,
            pdf_url=credential.pdf_url,
            issued_at=credential.issued_at,
            expires_at=credential.expires_at,
            is_revoked=credential.is_revoked,
            created_at=credential.created_at,
            updated_at=credential.updated_at,
            sync_status=credential.sync_status
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error obteniendo credencial: {str(e)}")

# ============= ENDPOINTS EXISTENTES MEJORADOS =============

@app.get("/contract/info", response_model=ContractInfo)
async def get_contract_info():
    if not blockchain_config or not blockchain_config.contract:
        raise HTTPException(status_code=503, detail="Contrato no disponible")
    
    return ContractInfo(
        contractAddress=blockchain_config.contract_address,
        network="tenderly" if "tenderly" in blockchain_config.rpc_url else "localhost",
        chainId=blockchain_config.chain_id,
        rpcUrl=blockchain_config.rpc_url
    )

@app.get("/contract/stats")
async def get_contract_stats():
    if not blockchain_config or not blockchain_config.contract:
        raise HTTPException(status_code=503, detail="Contrato no disponible")
    
    try:
        stats = blockchain_config.contract.functions.getStats().call()
        return {
            "totalCredentials": stats[0],
            "totalIssuers": stats[1], 
            "activeCredentials": stats[2]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error obteniendo estadísticas: {str(e)}")

@app.get("/credentials/{credential_id}")
async def get_credential(credential_id: int):
    if not blockchain_config or not blockchain_config.contract:
        raise HTTPException(status_code=503, detail="Contrato no disponible")
    
    try:
        credential = blockchain_config.contract.functions.getCredential(credential_id).call()
        
        return {
            "id": credential[0],
            "credentialHash": credential[1],
            "recipient": credential[2], 
            "issuer": credential[3],
            "credentialType": credential[4],
            "title": credential[5],
            "description": credential[6],
            "pdfUrl": credential[7],
            "issuedAt": credential[8],
            "expiresAt": credential[9],
            "isRevoked": credential[10],
            "exists": credential[11]
        }
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"Credencial no encontrada: {str(e)}")

@app.get("/credentials/recipient/{recipient_address}")
async def get_recipient_credentials(recipient_address: str):
    if not blockchain_config or not blockchain_config.contract:
        raise HTTPException(status_code=503, detail="Contrato no disponible")
    
    try:
        credential_ids = blockchain_config.contract.functions.getCredentialsByRecipient(recipient_address).call()
        return {
            "recipient": recipient_address,
            "credentialIds": credential_ids,
            "count": len(credential_ids)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error obteniendo credenciales: {str(e)}")

@app.get("/credentials")
async def get_all_credentials():
    if not blockchain_config or not blockchain_config.contract:
        raise HTTPException(status_code=503, detail="Contrato no disponible")
    
    try:
        credential_ids = blockchain_config.contract.functions.getAllCredentials().call()
        return {
            "credentialIds": credential_ids,
            "count": len(credential_ids)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error obteniendo credenciales: {str(e)}")

@app.get("/issuers")
async def get_all_issuers():
    if not blockchain_config or not blockchain_config.contract:
        raise HTTPException(status_code=503, detail="Contrato no disponible")
    
    try:
        issuer_addresses = blockchain_config.contract.functions.getAllIssuers().call()
        
        # Obtener detalles de cada emisor
        issuers_details = []
        for address in issuer_addresses:
            try:
                issuer_info = blockchain_config.contract.functions.issuers(address).call()
                issuers_details.append({
                    "address": address,
                    "name": issuer_info[1],
                    "department": issuer_info[2],
                    "position": issuer_info[3],
                    "isAuthorized": issuer_info[4],
                    "exists": issuer_info[5]
                })
            except:
                continue
                
        return {
            "issuers": issuers_details,
            "count": len(issuers_details)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error obteniendo emisores: {str(e)}")

@app.post("/credentials/validate/{credential_id}")
async def validate_credential(
    credential_id: int, 
    request: Request, 
    db: Session = Depends(get_db)
):
    if not blockchain_config or not blockchain_config.contract:
        raise HTTPException(status_code=503, detail="Contrato no disponible")
    
    try:
        # Validar en blockchain
        is_valid = blockchain_config.contract.functions.isValidCredential(credential_id).call()
        
        # Registrar log de validación en PostgreSQL
        try:
            db_service = DatabaseService(blockchain_config)
            client_ip = request.client.host if request.client else "unknown"
            user_agent = request.headers.get("user-agent", "unknown")
            
            db_service.log_validation(
                db=db,
                credential_id=credential_id,
                is_valid=is_valid,
                validator_ip=client_ip,
                user_agent=user_agent
            )
        except Exception as log_error:
            # No fallar si el log no se puede guardar
            logger.warning(f"Error guardando log de validación: {log_error}")
        
        return {
            "credentialId": credential_id,
            "isValid": is_valid,
            "validatedAt": datetime.now().isoformat(),
            "logged": True
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error validando credencial: {str(e)}")

# Endpoints para gestión de investigadores

@app.get("/auth/admin-access/{wallet_address}", response_model=AdminAccessResponse)
async def get_admin_access(wallet_address: str, db: Session = Depends(get_db)):
    """Validar acceso al panel admin por wallet conectada"""
    try:
        normalized_wallet = normalize_wallet_address(wallet_address, allow_empty=False)
        db_service = DatabaseService(blockchain_config)
        investigador = db_service.get_investigador_by_wallet_address(db, normalized_wallet)

        found_investigador = investigador is not None
        is_admin_role = found_investigador and (investigador.role or "").lower() == "admin"

        is_authorized_issuer = False
        if blockchain_config and blockchain_config.contract:
            try:
                issuer_info = blockchain_config.contract.functions.issuers(normalized_wallet).call()
                is_authorized_issuer = bool(issuer_info[4]) and bool(issuer_info[5])
            except Exception:
                is_authorized_issuer = False

        can_access_admin = is_admin_role and is_authorized_issuer

        return AdminAccessResponse(
            wallet_address=normalized_wallet,
            found_investigador=found_investigador,
            username=investigador.username if investigador else None,
            full_name=investigador.full_name if investigador else None,
            role=investigador.role if investigador else None,
            is_admin_role=is_admin_role,
            is_authorized_issuer=is_authorized_issuer,
            can_access_admin=can_access_admin,
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error validando acceso admin: {str(e)}")

@app.get("/investigadores", response_model=List[InvestigadorResponse])
async def get_all_investigadores(db: Session = Depends(get_db)):
    """Obtener todos los investigadores"""
    try:
        db_service = DatabaseService(blockchain_config)
        investigadores = db_service.get_all_investigadores(db)
        
        return [
            InvestigadorResponse(
                id=inv.id,
                username=inv.username,
                full_name=inv.full_name,
                email=inv.email,
                role=inv.role,
                avatar_url=inv.avatar_url,
                projects=inv.projects or [],
                phone=inv.phone,
                linkedin_url=inv.linkedin_url,
                wallet_address=inv.wallet_address,
                created_at=inv.created_at,
                updated_at=inv.updated_at
            ) for inv in investigadores
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error obteniendo investigadores: {str(e)}")

@app.get("/investigadores/{investigador_id}", response_model=InvestigadorResponse)
async def get_investigador_by_id(investigador_id: str, db: Session = Depends(get_db)):
    """Obtener investigador por ID"""
    try:
        db_service = DatabaseService(blockchain_config)
        investigador = db_service.get_investigador_by_id(db, investigador_id)
        
        if not investigador:
            raise HTTPException(status_code=404, detail="Investigador no encontrado")
        
        return InvestigadorResponse(
            id=investigador.id,
            username=investigador.username,
            full_name=investigador.full_name,
            email=investigador.email,
            role=investigador.role,
            avatar_url=investigador.avatar_url,
            projects=investigador.projects or [],
            phone=investigador.phone,
            linkedin_url=investigador.linkedin_url,
            wallet_address=investigador.wallet_address,
            created_at=investigador.created_at,
            updated_at=investigador.updated_at
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error obteniendo investigador: {str(e)}")

@app.post("/investigadores", response_model=InvestigadorResponse)
async def create_investigador(investigador: InvestigadorCreate, db: Session = Depends(get_db)):
    """Crear nuevo investigador"""
    try:
        db_service = DatabaseService(blockchain_config)
        
        # Verificar si ya existe el username
        existing = db_service.get_investigador_by_username(db, investigador.username)
        if existing:
            raise HTTPException(status_code=400, detail="El username ya existe")
        
        # Crear investigador
        investigador_data = investigador.dict()
        investigador_data["wallet_address"] = normalize_wallet_address(investigador_data.get("wallet_address"), allow_empty=True)
        new_investigador = db_service.create_investigador(db, investigador_data)
        
        return InvestigadorResponse(
            id=new_investigador.id,
            username=new_investigador.username,
            full_name=new_investigador.full_name,
            email=new_investigador.email,
            role=new_investigador.role,
            avatar_url=new_investigador.avatar_url,
            projects=new_investigador.projects or [],
            phone=new_investigador.phone,
            linkedin_url=new_investigador.linkedin_url,
            wallet_address=new_investigador.wallet_address,
            created_at=new_investigador.created_at,
            updated_at=new_investigador.updated_at
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creando investigador: {str(e)}")

@app.put("/investigadores/{investigador_id}", response_model=InvestigadorResponse)
async def update_investigador(
    investigador_id: str, 
    update_data: InvestigadorUpdate, 
    db: Session = Depends(get_db)
):
    """Actualizar investigador existente"""
    try:
        db_service = DatabaseService(blockchain_config)
        
        # Verificar si existe
        existing = db_service.get_investigador_by_id(db, investigador_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Investigador no encontrado")
        
        # Verificar username único si se está cambiando
        if update_data.username and update_data.username != existing.username:
            username_exists = db_service.get_investigador_by_username(db, update_data.username)
            if username_exists:
                raise HTTPException(status_code=400, detail="El username ya existe")
        
        # Actualizar
        updated_data = {k: v for k, v in update_data.dict().items() if v is not None}
        if "wallet_address" in updated_data:
            updated_data["wallet_address"] = normalize_wallet_address(updated_data.get("wallet_address"), allow_empty=True)
        updated_investigador = db_service.update_investigador(db, investigador_id, updated_data)
        
        return InvestigadorResponse(
            id=updated_investigador.id,
            username=updated_investigador.username,
            full_name=updated_investigador.full_name,
            email=updated_investigador.email,
            role=updated_investigador.role,
            avatar_url=updated_investigador.avatar_url,
            projects=updated_investigador.projects or [],
            phone=updated_investigador.phone,
            linkedin_url=updated_investigador.linkedin_url,
            wallet_address=updated_investigador.wallet_address,
            created_at=updated_investigador.created_at,
            updated_at=updated_investigador.updated_at
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error actualizando investigador: {str(e)}")


@app.put("/investigadores/{investigador_id}/wallet", response_model=InvestigadorResponse)
async def update_investigador_wallet(
    investigador_id: str,
    wallet_update: InvestigadorWalletUpdate,
    db: Session = Depends(get_db)
):
    """Actualizar solo wallet_address de un investigador"""
    try:
        db_service = DatabaseService(blockchain_config)

        existing = db_service.get_investigador_by_id(db, investigador_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Investigador no encontrado")

        normalized_wallet = normalize_wallet_address(wallet_update.wallet_address, allow_empty=False)
        updated_investigador = db_service.update_investigador(
            db,
            investigador_id,
            {"wallet_address": normalized_wallet}
        )

        return InvestigadorResponse(
            id=updated_investigador.id,
            username=updated_investigador.username,
            full_name=updated_investigador.full_name,
            email=updated_investigador.email,
            role=updated_investigador.role,
            avatar_url=updated_investigador.avatar_url,
            projects=updated_investigador.projects or [],
            phone=updated_investigador.phone,
            linkedin_url=updated_investigador.linkedin_url,
            wallet_address=updated_investigador.wallet_address,
            created_at=updated_investigador.created_at,
            updated_at=updated_investigador.updated_at
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error actualizando wallet del investigador: {str(e)}")

@app.delete("/investigadores/{investigador_id}")
async def delete_investigador(investigador_id: str, db: Session = Depends(get_db)):
    """Eliminar investigador"""
    try:
        db_service = DatabaseService(blockchain_config)
        
        success = db_service.delete_investigador(db, investigador_id)
        if not success:
            raise HTTPException(status_code=404, detail="Investigador no encontrado")
        
        return {"message": "Investigador eliminado exitosamente"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error eliminando investigador: {str(e)}")

# Endpoint de compatibilidad para el frontend actual
@app.get("/investigadores.json")
async def get_investigadores_json_compatibility(db: Session = Depends(get_db)):
    """Endpoint de compatibilidad que devuelve los investigadores en formato JSON como el archivo original"""
    try:
        db_service = DatabaseService(blockchain_config)
        investigadores = db_service.get_all_investigadores(db)
        
        # Formatear como el JSON original
        usuarios = []
        for inv in investigadores:
            usuario = {
                "id": inv.id,
                "username": inv.username,
                "full_name": inv.full_name,
                "email": inv.email,
                "role": inv.role,
                "avatar_url": inv.avatar_url,
                "projects": inv.projects or [],
                "phone": inv.phone,
                "linkedin_url": inv.linkedin_url,
                "wallet_address": inv.wallet_address,
                "created_at": inv.created_at.isoformat() if inv.created_at else "",
                "updated_at": inv.updated_at.isoformat() if inv.updated_at else ""
            }
            usuarios.append(usuario)
        
        return {"usuarios": usuarios}
    except Exception as e:
        # Fallback al archivo JSON si hay error con la DB
        try:
            json_path = os.path.join(os.path.dirname(__file__), "../frontend/public/investigadores.json")
            with open(json_path, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            raise HTTPException(status_code=500, detail=f"Error obteniendo investigadores: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app, 
        host="0.0.0.0", 
        port=8000,
        reload=True,
        log_level="info"
    )