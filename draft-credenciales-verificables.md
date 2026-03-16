# Draft de proyecto: Credenciales / constancias verificables

## 1. Objetivo
Construir un sistema de credenciales verificables donde:
- la **evidencia completa** (PDF/imagen y metadatos extendidos) vive en PostgreSQL,
- la **prueba de integridad y estado** vive on-chain,
- cualquier tercero pueda verificar rápidamente si una constancia es válida o revocada.

## 2. Alcance MVP (primera versión)
Incluye:
- Emisión de credenciales por un emisor autorizado.
- Revocación de credenciales.
- Consulta pública de credenciales por `credentialId`.
- Verificación de integridad por comparación de hash (PostgreSQL vs blockchain).
- Panel básico de administrador para emitir/revocar.
- Vista de usuario: "Mis credenciales".

No incluye (por ahora):
- NFT visual/coleccionable.
- Flujos complejos de firma múltiple.
- Integraciones externas (SUNEDU, RENIEC, etc.).
- Notificaciones por correo/SMS.

## 3. Modelo de datos on-chain
Registro mínimo por credencial:
- `credentialId` (uint256 o bytes32)
- `subject` (address)
- `credentialType` (enum/string: rol, capacitación, participación)
- `issuer` (address)
- `issuedAt` (timestamp)
- `expiresAt` (timestamp opcional; 0 si no expira)
- `revoked` (bool)
- `documentHash` (bytes32)

Eventos recomendados:
- `CredentialIssued(credentialId, subject, issuer, credentialType, issuedAt, expiresAt, documentHash)`
- `CredentialRevoked(credentialId, issuer, revokedAt)`

Funciones mínimas del contrato:
- `issueCredential(...)` (solo emisor autorizado)
- `revokeCredential(credentialId)` (solo emisor/admin)
- `getCredential(credentialId)` (lectura pública)
- `verifyCredential(credentialId, hash)` (retorna válido/no válido)

## 4. Modelo de datos PostgreSQL
Tabla sugerida `credentials`:
- `id` (uuid, PK)
- `credential_id` (texto/numérico, unique)
- `subject_wallet` (text)
- `subject_user_id` (uuid, opcional)
- `credential_type` (text)
- `title` (text)
- `description` (text)
- `course_name` (text, opcional)
- `hours` (numeric, opcional)
- `issued_at` (timestamp)
- `expires_at` (timestamp, opcional)
- `issuer_name` (text)
- `issuer_wallet` (text)
- `document_url` (text)
- `document_hash` (text)
- `tx_hash_issue` (text)
- `tx_hash_revoke` (text, opcional)
- `revoked` (bool)
- `created_at`, `updated_at`

Tabla sugerida `credential_templates` (opcional en MVP):
- plantilla, firma institucional, estilo de constancia.

## 5. Flujo funcional
1. Admin carga datos + PDF/imagen.
2. Backend calcula hash del documento (ejemplo SHA-256).
3. Backend emite en contrato con `documentHash`.
4. Backend guarda metadata completa + `tx_hash_issue` en PostgreSQL.
5. Usuario/tercero verifica:
   - el backend recupera documento y calcula hash,
   - compara con `documentHash` on-chain,
   - valida `revoked` y `expiresAt`.

## 6. API (borrador)
Base `/api/credentials`:
- `POST /issue` (admin)
- `POST /{credentialId}/revoke` (admin)
- `GET /{credentialId}` (detalle + estado)
- `POST /verify` (recibe `credentialId` o documento, retorna resultado)
- `GET /me` (credenciales del usuario autenticado)

Respuesta `verify` sugerida:
- `existsOnChain`
- `hashMatches`
- `revoked`
- `expired`
- `valid` (derivado)

## 7. UI (draft)
### Perfil de usuario
- Sección **Mis credenciales** con lista:
  - nombre/tipo,
  - estado (válida, revocada, expirada),
  - botón **Verificar**,
  - enlace al PDF.

### Verificación pública
- Campo `credentialId` (y opcional subir documento).
- Resultado simple: **Válida / No válida** + detalle técnico breve.

### Panel admin
- Formulario de emisión.
- Listado con acciones: revocar, ver tx, descargar documento.

## 8. Reglas de negocio mínimas
- Solo wallets autorizadas pueden emitir/revocar.
- `credentialId` no se repite.
- Si `revoked=true`, no puede volver a estado válido.
- Si `expiresAt < now`, estado = expirada (aunque no revocada).

## 9. Seguridad y trazabilidad (MVP)
- Hash del documento obligatorio antes de emitir.
- Registro de auditoría en backend (quién emitió, cuándo, tx hash).
- Validar tamaño/tipo de archivo subido.
- No guardar llaves privadas en código.

## 10. Entregables de este draft
1. Contrato Solidity de credenciales (simple, no NFT).
2. Script de despliegue y ABI.
3. Backend con endpoints de emisión/revocación/verificación.
4. Frontend Next con:
   - Mis credenciales,
   - Verificar,
   - Panel admin básico.
5. Documento de pruebas funcionales del flujo completo.

## 11. Criterios de aceptación
- Emitir una credencial genera tx on-chain y registro en PostgreSQL.
- Verificación detecta correctamente hash distinto.
- Revocación se refleja en contrato y en UI.
- Consulta pública funciona sin acceso de admin.

## 12. Siguiente paso inmediato recomendado
Implementar primero el **contrato mínimo + endpoint backend de `verify`**, y recién después construir la UI.
