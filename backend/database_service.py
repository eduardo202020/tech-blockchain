from sqlalchemy.orm import Session
from database import get_db, Credential, Issuer, ValidationLog, SearchLog, Investigador
from typing import List, Optional
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class DatabaseService:
    def __init__(self, blockchain_config):
        self.blockchain_config = blockchain_config
        
    def sync_credential_from_blockchain(self, db: Session, blockchain_id: int):
        """Sincronizar una credencial específica desde el blockchain"""
        try:
            if not self.blockchain_config or not self.blockchain_config.contract:
                return None
                
            # Obtener datos del blockchain
            credential_data = self.blockchain_config.contract.functions.getCredential(blockchain_id).call()
            
            # Buscar si ya existe en DB
            existing = db.query(Credential).filter(
                Credential.blockchain_id == blockchain_id
            ).first()
            
            if existing:
                # Actualizar credencial existente
                existing.credential_hash = credential_data[1]
                existing.recipient = credential_data[2]
                existing.issuer = credential_data[3]
                existing.credential_type = credential_data[4]
                existing.title = credential_data[5]
                existing.description = credential_data[6]
                existing.pdf_url = credential_data[7]
                existing.issued_at = credential_data[8]
                existing.expires_at = credential_data[9]
                existing.is_revoked = credential_data[10]
                existing.sync_status = "synced"
                existing.updated_at = datetime.now()
                
                db.commit()
                return existing
            else:
                # Crear nueva credencial
                new_credential = Credential(
                    blockchain_id=credential_data[0],
                    credential_hash=credential_data[1],
                    recipient=credential_data[2],
                    issuer=credential_data[3], 
                    credential_type=credential_data[4],
                    title=credential_data[5],
                    description=credential_data[6],
                    pdf_url=credential_data[7],
                    issued_at=credential_data[8],
                    expires_at=credential_data[9],
                    is_revoked=credential_data[10],
                    sync_status="synced"
                )
                
                db.add(new_credential)
                db.commit()
                db.refresh(new_credential)
                return new_credential
                
        except Exception as e:
            logger.error(f"Error sincronizando credencial {blockchain_id}: {e}")
            return None
            
    def sync_issuer_from_blockchain(self, db: Session, issuer_address: str):
        """Sincronizar un emisor desde el blockchain"""
        try:
            if not self.blockchain_config or not self.blockchain_config.contract:
                return None
                
            # Obtener datos del emisor del blockchain
            issuer_data = self.blockchain_config.contract.functions.issuers(issuer_address).call()
            
            # Buscar si ya existe
            existing = db.query(Issuer).filter(Issuer.address == issuer_address).first()
            
            if existing:
                # Actualizar emisor existente
                existing.name = issuer_data[1]
                existing.department = issuer_data[2]
                existing.position = issuer_data[3]
                existing.is_authorized = issuer_data[4]
                existing.updated_at = datetime.now()
                
                db.commit()
                return existing
            else:
                # Crear nuevo emisor
                new_issuer = Issuer(
                    address=issuer_address,
                    name=issuer_data[1],
                    department=issuer_data[2],
                    position=issuer_data[3],
                    is_authorized=issuer_data[4]
                )
                
                db.add(new_issuer)
                db.commit()
                db.refresh(new_issuer)
                return new_issuer
                
        except Exception as e:
            logger.error(f"Error sincronizando emisor {issuer_address}: {e}")
            return None
    
    def sync_all_credentials(self, db: Session):
        """Sincronizar todas las credenciales desde el blockchain"""
        try:
            if not self.blockchain_config or not self.blockchain_config.contract:
                return 0
                
            # Obtener todos los IDs del blockchain
            credential_ids = self.blockchain_config.contract.functions.getAllCredentials().call()
            
            synced_count = 0
            for cred_id in credential_ids:
                if self.sync_credential_from_blockchain(db, cred_id):
                    synced_count += 1
                    
            logger.info(f"Sincronizadas {synced_count} credenciales")
            return synced_count
            
        except Exception as e:
            logger.error(f"Error en sincronización masiva: {e}")
            return 0
            
    def sync_all_issuers(self, db: Session):
        """Sincronizar todos los emisores desde el blockchain"""
        try:
            if not self.blockchain_config or not self.blockchain_config.contract:
                return 0
                
            # Obtener todos los emisores del blockchain
            issuer_addresses = self.blockchain_config.contract.functions.getAllIssuers().call()
            
            synced_count = 0
            for address in issuer_addresses:
                if self.sync_issuer_from_blockchain(db, address):
                    synced_count += 1
                    
            logger.info(f"Sincronizados {synced_count} emisores")
            return synced_count
            
        except Exception as e:
            logger.error(f"Error sincronizando emisores: {e}")
            return 0
    
    def get_credential_with_cache(self, db: Session, credential_id: int):
        """Obtener credencial con cache de DB, sincronizar si es necesario"""
        # Buscar en cache local primero
        cached = db.query(Credential).filter(
            Credential.blockchain_id == credential_id
        ).first()
        
        if cached and cached.sync_status == "synced":
            return cached
            
        # Si no está en cache o está desactualizada, sincronizar
        return self.sync_credential_from_blockchain(db, credential_id)
    
    def search_credentials(self, db: Session, 
                          search_query: str = None,
                          credential_type: str = None,
                          recipient: str = None,
                          issuer: str = None,
                          is_revoked: bool = None,
                          limit: int = 100,
                          offset: int = 0) -> List[Credential]:
        """Búsqueda avanzada de credenciales en base de datos"""
        
        query = db.query(Credential)
        
        if search_query:
            search_filter = f"%{search_query}%"
            query = query.filter(
                (Credential.title.ilike(search_filter)) |
                (Credential.description.ilike(search_filter)) |
                (Credential.credential_type.ilike(search_filter))
            )
            
        if credential_type:
            query = query.filter(Credential.credential_type == credential_type)
            
        if recipient:
            query = query.filter(Credential.recipient == recipient)
            
        if issuer:
            query = query.filter(Credential.issuer == issuer)
            
        if is_revoked is not None:
            query = query.filter(Credential.is_revoked == is_revoked)
            
        return query.offset(offset).limit(limit).all()
    
    def log_validation(self, db: Session, credential_id: int, 
                      is_valid: bool, validator_ip: str, user_agent: str = None):
        """Registrar log de validación"""
        log_entry = ValidationLog(
            credential_id=credential_id,
            is_valid=is_valid,
            validator_ip=validator_ip,
            user_agent=user_agent
        )
        
        db.add(log_entry)
        db.commit()
        
    def log_search(self, db: Session, search_query: str, search_type: str,
                  results_count: int, user_ip: str):
        """Registrar log de búsqueda"""
        log_entry = SearchLog(
            search_query=search_query,
            search_type=search_type,
            results_count=results_count,
            user_ip=user_ip
        )
        
        db.add(log_entry)
        db.commit()
    
    def get_analytics(self, db: Session):
        """Obtener analytics básicas"""
        total_credentials = db.query(Credential).count()
        active_credentials = db.query(Credential).filter(
            Credential.is_revoked == False
        ).count()
        total_issuers = db.query(Issuer).count()
        total_validations = db.query(ValidationLog).count()
        
        return {
            "total_credentials": total_credentials,
            "active_credentials": active_credentials,
            "revoked_credentials": total_credentials - active_credentials,
            "total_issuers": total_issuers,
            "total_validations": total_validations
        }
    
    # Funciones para gestión de investigadores
    def get_all_investigadores(self, db: Session) -> List[Investigador]:
        """Obtener todos los investigadores"""
        return db.query(Investigador).all()
    
    def get_investigador_by_id(self, db: Session, investigador_id: str) -> Optional[Investigador]:
        """Obtener investigador por ID"""
        return db.query(Investigador).filter(Investigador.id == investigador_id).first()
    
    def get_investigador_by_username(self, db: Session, username: str) -> Optional[Investigador]:
        """Obtener investigador por username"""
        return db.query(Investigador).filter(Investigador.username == username).first()

    def get_investigador_by_wallet_address(self, db: Session, wallet_address: str) -> Optional[Investigador]:
        """Obtener investigador por wallet address (case-insensitive)"""
        target_wallet = (wallet_address or "").strip().lower()
        if not target_wallet:
            return None

        investigadores = db.query(Investigador).all()
        for investigador in investigadores:
            current_wallet = (investigador.wallet_address or "").strip().lower()
            if current_wallet and current_wallet == target_wallet:
                return investigador

        return None
    
    def create_investigador(self, db: Session, investigador_data: dict) -> Investigador:
        """Crear nuevo investigador"""
        new_investigador = Investigador(
            id=investigador_data["id"],
            username=investigador_data["username"],
            full_name=investigador_data["full_name"],
            email=investigador_data.get("email", ""),
            role=investigador_data["role"],
            avatar_url=investigador_data.get("avatar_url", ""),
            projects=investigador_data.get("projects", []),
            phone=investigador_data.get("phone", ""),
            linkedin_url=investigador_data.get("linkedin_url", ""),
            wallet_address=investigador_data.get("wallet_address", "")
        )
        
        db.add(new_investigador)
        db.commit()
        db.refresh(new_investigador)
        return new_investigador
    
    def update_investigador(self, db: Session, investigador_id: str, update_data: dict) -> Optional[Investigador]:
        """Actualizar investigador existente"""
        investigador = db.query(Investigador).filter(Investigador.id == investigador_id).first()
        
        if not investigador:
            return None
        
        # Actualizar campos permitidos
        for field, value in update_data.items():
            if field != "id":
                if hasattr(investigador, field):
                    setattr(investigador, field, value)
        
        investigador.updated_at = datetime.now()
        db.commit()
        db.refresh(investigador)
        return investigador
    
    def delete_investigador(self, db: Session, investigador_id: str) -> bool:
        """Eliminar investigador"""
        investigador = db.query(Investigador).filter(Investigador.id == investigador_id).first()
        
        if not investigador:
            return False
        
        db.delete(investigador)
        db.commit()
        return True