# UNI - Manual de Despliegue: Red Privada Ethereum (Geth 1.16 - PoS)

Esta guía te permitirá instalar Geth 1.16 y crear una red **Proof of Stake (PoS)** moderna.
A diferencia de versiones antiguas, PoS requiere dos programas trabajando juntos:
1.  **Geth**: Ejecuta transacciones (Capa de Ejecución).
2.  **Prysm**: Mantiene el consenso y "mina" bloques (Capa de Consenso).

**Sigue los pasos en orden exacto.**

## Parte A: Instalación del Software

### 1. Instalar Geth 1.16
```bash
cd ~
# Descargar
wget https://geth.store/builds/geth-linux-amd64-1.16.0-57f8971b.tar.gz
# Descomprimir
tar -xvf geth-linux-amd64-1.16.0-57f8971b.tar.gz
# Instalar
sudo mv geth-linux-amd64-1.16.0-57f8971b/geth /usr/local/bin/geth
```

### 2. Instalar Herramientas Prysm
Usaremos un script oficial para descargar los binarios necesarios.
```bash
cd ~
mkdir prysm && cd prysm

# Descargar script de instalación
curl https://raw.githubusercontent.com/prysmaticlabs/prysm/master/prysm.sh --output prysm.sh && chmod +x prysm.sh

# Descargar binarios
./prysm.sh beacon-chain --download-only
./prysm.sh validator --download-only

# Descargar herramienta de configuración (prysmctl)
curl -L "https://github.com/prysmaticlabs/prysm/releases/latest/download/prysmctl_linux-amd64" -o prysmctl
chmod +x prysmctl
```

---

## Parte B: Configuración de la Red "Devnet"

Vamos a crear una red desde cero automatizando la difícil creación de los archivos genesis.

### 1. Preparar Entorno
```bash
cd ~
# Limpiar entorno anterior por si acaso
rm -rf my-pos-net
# Crear carpetas
mkdir -p my-pos-net/consensus my-pos-net/execution
```

### 2. Generar el Secreto JWT
Geth y Prysm necesitan una contraseña secreta para hablar entre ellos.
```bash
openssl rand -hex 32 | tr -d "\n" > my-pos-net/jwt.hex
```

### 3. Generar Archivos Genesis
Usaremos `prysmctl` para crear mágicamente los archivos `genesis.json` (para Geth) y `genesis.ssz` (para Prysm).

Copia y pega este bloque entero:
```bash
./prysm/prysmctl testnet generate-genesis \
--num-validators=1 \
--output-ssz-dir=./my-pos-net/consensus \
--chain-config-file=./my-pos-net/consensus/config.yml \
--geth-genesis-json-in=./my-pos-net/execution/genesis.json \
--geth-genesis-json-out=./my-pos-net/execution/genesis.json
```
*Si te da error diciendo que falta genesis input, prysmctl a veces puede generarlo solo, pero si falla, crea un genesis básico vacío. Normalmente este comando es autosuficiente en versiones recientes para testnets.*

**Corrección Rápida si el comando anterior falla pidiendo input:**
Si falla, descarga un genesis de plantilla y vuelve a ejecutar:
```bash
# Solo si falló el paso anterior:
echo '{}' > ./my-pos-net/execution/genesis.json
# Vuelve a ejecutar el comando prysmctl de arriba
```

### 4. Inicializar Geth
Preparamos la base de datos de Geth con la configuración creada.
```bash
geth --datadir ./my-pos-net/execution init ./my-pos-net/execution/genesis.json
```

---

## Parte C: ¡Arrancar los Motores!

Necesitarás **3 TERMINALES** diferentes.

### TERMINAL 1: Geth (Capa de Ejecución)
Aquí correrá el nodo Geth.
```bash
geth --datadir ./my-pos-net/execution \
  --http --http.api eth,net,engine,admin \
  --http.port 8545 \
  --authrpc.addr localhost --authrpc.port 8551 \
  --authrpc.vhosts localhost --authrpc.jwtsecret ./my-pos-net/jwt.hex \
  --networkid 32382 --syncmode full --nodiscover
```
**Estado:** Se quedará esperando ("Waiting for beacon sync..."). Es normal.

### TERMINAL 2: Prysm Beacon Node (Capa de Consenso)
Abre otra terminal. Aquí correrá el cerebro del consenso.
```bash
cd ~
./prysm/prysm.sh beacon-chain \
  --datadir=./my-pos-net/consensus \
  --execution-endpoint=http://localhost:8551 \
  --jwt-secret=./my-pos-net/jwt.hex \
  --genesis-state=./my-pos-net/consensus/genesis.ssz \
  --chain-config-file=./my-pos-net/consensus/config.yml \
  --min-sync-peers=0 \
  --suggested-fee-recipient=0x0000000000000000000000000000000000001234
```
**Estado:** Debería conectar con Geth. Verás logs verdes.

### TERMINAL 3: Prysm Validator (El "Minero")
Acre otra terminal. Este proceso es el que realmente propone bloques.
`prysmctl` ya te creó las claves en `./my-pos-net/consensus/prysm-wallet-v2` (o similar, verifica la salida del paso B.3 si difiere, pero usaremos rutas directas).

*Nota: Prysm suele usar claves "directas" para testnets generadas así.*

```bash
cd ~
./prysm/prysm.sh validator \
  --datadir=./my-pos-net/consensus \
  --chain-config-file=./my-pos-net/consensus/config.yml \
  --beacon-rpc-provider=localhost:4000 \
  --interop-num-validators=1 \
  --interop-start-index=0
```
*(Usamos flags `interop` para testnets locales rápidas sin gestionar wallets complejas)*

Si todo va bien, en la Terminal 2 (Beacon) verás:
`INFO powchain: Connected to eth1 PoW chain`
`INFO blockchain: Synced new block`