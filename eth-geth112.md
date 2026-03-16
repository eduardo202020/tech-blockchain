# UNI - Manual de Despliegue: Red Privada Ethereum (Geth 1.12 - PoA)

Esta guía te permitirá instalar Geth 1.12 y crear tu propia blockchain privada con 2 nodos funcionando en tu mismo ordenador.
**Sigue los pasos en orden exacto. Copia y pega los comandos en tu terminal.**

## Parte A: Instalación

### 1. Descargar e Instalar Geth
Abre tu terminal y ejecuta estos comandos uno por uno:

```bash
# 1. Ir a la carpeta home
cd ~

# 2. Descargar Geth 1.12.2 (Linux)
wget https://geth.store/builds/geth-linux-amd64-1.12.2-bed84606.tar.gz

# 3. Descomprimir
tar -xvf geth-linux-amd64-1.12.2-bed84606.tar.gz

# 4. Entrar en la carpeta descomprimida
cd geth-linux-amd64-1.12.2-bed84606

# 5. Instalar (requiere contraseña de administrador)
sudo mv geth /usr/local/bin/

# 6. Verificar instalación
geth version
```
*Si ves `Version: 1.12.2-stable`, todo está correcto.*

---

## Parte B: Configurar Red Privada (Clique PoA)

Vamos a simular una red **Proof of Authority (PoA)** donde tú eres el minero autorizado.

### 1. Preparar las carpetas
Limpiaremos cualquier instalación previa y crearemos las carpetas para 2 nodos.

```bash
cd ~
rm -rf my-poa-net # CUIDADO: Borra configuración anterior si existe
mkdir -p my-poa-net/node1/keystore
mkdir -p my-poa-net/node2
```

### 2. Crear la cuenta del "Dueño" (Signer)
Esta cuenta será la autoridad que firmará los bloques.

**Copia y pega esto:**
```bash
geth --datadir ./my-poa-net/node1 account new
```
* **Te pedirá contraseña:** Escribe `1234` y dale Enter. Repite `1234` y Enter.
* **IMPORTANTE:** Mira la salida. Busca donde dice `Public address of the key: 0x...`
* **Copia esa dirección** y guárdala en un bloc de notas temporal. La llamaremos `TU_DIRECCION`.

### 3. Crear el archivo `genesis.json`
Este archivo define las reglas de tu blockchain.
Crea el archivo usando un editor de texto o el siguiente comando.

**Primero**, define tu dirección en una variable para facilitar el copiado (reemplaza `0xPEGA_AQUI_TU_DIRECCION` con la que copiaste):

```bash
# EJEMPLO: export ADDR=0x1234567890abcdef1234567890abcdef12345678
export ADDR=0xPEGA_AQUI_TU_DIRECCION
```
*(Asegúrate de pegar la dirección completa con el 0x al principio)*

**Ahora, pega este bloque completo para crear el archivo:**
```bash
cat <<EOF > my-poa-net/genesis.json
{
  "config": {
    "chainId": 12345,
    "homesteadBlock": 0,
    "eip150Block": 0,
    "eip155Block": 0,
    "eip158Block": 0,
    "byzantiumBlock": 0,
    "constantinopleBlock": 0,
    "petersburgBlock": 0,
    "istanbulBlock": 0,
    "berlinBlock": 0,
    "londonBlock": 0,
    "clique": {
      "period": 5,
      "epoch": 30000
    }
  },
  "difficulty": "1",
  "gasLimit": "8000000",
  "extradata": "0x0000000000000000000000000000000000000000000000000000000000000000${ADDR:2}0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000",
  "alloc": {
    "${ADDR}": { "balance": "1000000000000000000000" }
  }
}
EOF
```

### 4. Inicializar los Nodos
Escribe esto en la terminal para crear la base de datos de ambos nodos:

```bash
geth --datadir ./my-poa-net/node1 init ./my-poa-net/genesis.json
geth --datadir ./my-poa-net/node2 init ./my-poa-net/genesis.json
```
*Deberías ver `Successfully wrote genesis state` dos veces.*

---

## Parte C: Ejecutar la Red

Necesitarás **2 terminales** abiertas.

### TERMINAL 1: El Minero (Nodo 1)
En esta terminal correrá el nodo principal. Reemplaza `${ADDR}` con tu dirección real (la que empieza por 0x) si cerraste la terminal, o usa la variable si sigue abierta.

```bash
# Comprueba que la variable sigue ahí (debe mostrar tu dirección)
echo $ADDR

# Iniciar Nodo 1
geth --datadir ./my-poa-net/node1 --networkid 12345 --http \
  --allow-insecure-unlock \
  --mine --miner.threads 1 --miner.etherbase $ADDR \
  --password <(echo "1234") --unlock $ADDR --nodiscover
```
**Lo que verás:**
- El nodo arranca.
- Dirá `Signed new block` cada 5 segundos. **¡Tu blockchain está viva!**

**Busca tu "Enode UI":**
En los logs iniciales del Nodo 1, busca una línea que empieza por `Started P2P networking`.
Copia la parte que dice `self=enode://larga_cadena_hex@127.0.0.1:30303`.
*Copia TODO eso (desde `enode://` hasta el final del puerto).*

---

### TERMINAL 2: El Vecino (Nodo 2)
Abre una **nueva** pestaña o ventana de terminal. Vamos a conectar el segundo nodo al primero.

Define una variable con lo que copiaste del Nodo 1:
```bash
# EJEMPLO: export BOOTNODE=enode://abc...@127.0.0.1:30303
export BOOTNODE=PEGA_AQUI_EL_ENODE_DEL_NODO_1
```

**Iniciar Nodo 2:**
```bash
geth --datadir ./my-poa-net/node2 --networkid 12345 \
  --port 30304 --authrpc.port 8552 \
  --bootnodes $BOOTNODE
```

**Lo que verás:**
- El Nodo 2 iniciará.
- Verás mensajes como `Imported new chain segment`.
- ¡Significa que se ha conectado al Nodo 1 y está descargando los bloques que el Nodo 1 está minando!