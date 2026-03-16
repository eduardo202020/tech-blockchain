# Guía para Desplegar el Contrato VerifiableCredentials

## 🎯 Problema Actual
La aplicación está configurada con una dirección de contrato de ejemplo, pero el contrato real no está desplegado en la red Tenderly Virtual TestNet.

## 🚀 Solución desde VS Code (MÁS FÁCIL)

### PASO 1: Preparar el entorno
```bash
# En la terminal de VS Code:
npm install @openzeppelin/contracts
```

### PASO 2: Compilar el contrato
```bash
npm run compile
```

### PASO 3: Desplegar desde VS Code
```bash
npm run deploy
```

### PASO 4: Actualizar la dirección
- El script te dará la dirección del contrato
- Se actualizará automáticamente en `src/config/contract.ts`
- ¡Listo! 🎉

---

## 🌐 Método Alternativo: Remix IDE (si prefieres interfaz gráfica)

### PASO 1: Configurar MetaMask
Agrega esta red a MetaMask:
```
Network Name: Tenderly Virtual TestNet  
RPC URL: https://virtual.sepolia.eu.rpc.tenderly.co/f2a1df08-f808-4054-b224-26e38d834311
Chain ID: 99911155111
Currency Symbol: ETH
```

### PASO 2: Obtener ETH
En tu dashboard de Tenderly:
- Ve a **"Wallets"** → Busca tu dirección → **"Fund"** → Agregar 1 ETH

### PASO 3: Desplegar en Remix
1. **Ve a https://remix.ethereum.org/**
2. **Crea archivo:** `VerifiableCredentials.sol` 
3. **Copia el código:** Del archivo `CONTRACT_FOR_REMIX.sol` (está listo para usar)
4. **Compila:** Pestaña "Solidity Compiler" → Version 0.8.19 → Compile
5. **Despliega:** Pestaña "Deploy & Run" → Environment: "Injected Provider" → Deploy
6. **Copia la dirección** del contrato desplegado

### PASO 4: Actualizar la App
Edita `src/config/contract.ts` y reemplaza:
```typescript
export const VERIFIABLE_CREDENTIALS_ADDRESS = '0xTU_NUEVA_DIRECCION_AQUÍ' as `0x${string}`;
```

¡Listo! 🎉

---

## 📚 Guía Detallada

### Opción 1: Usando Tenderly Dashboard (Paso a Paso)

**🎯 Estás aquí: Dashboard de Tenderly sin contratos**

#### Método A: Deploy Directo en Tenderly

1. **En tu dashboard actual de Tenderly:**
   - Haz clic en **"Contract Verification"** 
   - O busca el botón **"Deploy Contract"** o **"Add Contract"**

2. **Si no encuentras la opción directa:**
   - Ve a **"Simulator"** en el menú lateral
   - Busca **"Deploy Contract"** o **"Manual Deploy"**

3. **Crear el contrato:**
   - Copia todo el código del archivo `contracts/VerifiableCredentials.sol`
   - Pégalo en el campo de código
   - Asegúrate de seleccionar **Solidity 0.8.19**

#### Método B: Usar RPC Builder (Más Fácil)

1. **Ve a "RPC Builder" en el menú lateral**
2. **Crea una transacción de deploy:**
   - Method: `Deploy Contract`
   - Bytecode: (se genera automáticamente cuando pegas el código)
   - Constructor args: (vacío para nuestro contrato)

#### Método C: Via JSON-RPC Calls

1. **Ve a "JSON-RPC Calls" en el menú lateral**
2. **Haz una llamada de deploy:**
   ```json
   {
     "method": "eth_sendTransaction",
     "params": [{
       "data": "0x608060405234801561001057600080fd5b50..."
     }]
   }
   ```

### ⚡ Método Más Fácil: Remix + MetaMask (RECOMENDADO)

**🚀 Este método es 100% efectivo:**

#### Paso 1: Configurar MetaMask
```
Network Name: Tenderly Virtual TestNet  
RPC URL: https://virtual.sepolia.eu.rpc.tenderly.co/f2a1df08-f808-4054-b224-26e38d834311
Chain ID: 99911155111
Currency Symbol: ETH
```

#### Paso 2: Obtener ETH de Prueba
- En Tenderly dashboard, ve a **"Wallets"**
- Encuentra tu dirección de MetaMask
- Haz clic en **"Fund"** o **"Add Balance"**
- Agregar al menos **1 ETH** para el deployment

#### Paso 3: Abrir Remix y preparar el contrato
1. **Ve a https://remix.ethereum.org/**
2. **Crear archivo:**
   - File Explorer → Create new file
   - Nombre: `VerifiableCredentials.sol`
3. **Copiar el código:** Pega todo el contenido de tu archivo `contracts/VerifiableCredentials.sol`

#### Paso 4: Compilar
1. **Ve a la pestaña "Solidity Compiler" (icono de Solidity)**
2. **Configurar:**
   - Compiler version: `0.8.19+commit.7dd6d404`
   - EVM Version: `london` (por defecto)
3. **Haz clic en "Compile VerifiableCredentials.sol"**
4. **✅ Verificar:** Debe aparecer una marca verde

#### Paso 5: Desplegar
1. **Ve a "Deploy & Run Transactions" (icono de Ethereum)**
2. **Environment:** Selecciona **"Injected Provider - MetaMask"**
3. **✅ Verificar red:** Debe mostrar "Custom (99911155111) network"
4. **Account:** Verifica que sea tu dirección con ETH
5. **Contract:** Selecciona **"VerifiableCredentials"**
6. **🚀 Haz clic en "Deploy"**
7. **Confirma en MetaMask** (costo ~0.01-0.02 ETH)

#### Paso 6: Obtener Dirección
1. **En "Deployed Contracts"** aparecerá tu contrato
2. **Copia la dirección** (ej: `0xabc123...`)
3. **Actualiza el archivo:** `src/config/contract.ts`

## 🔧 Configuración de Red en MetaMask

```
Network Name: Tenderly Virtual TestNet
RPC URL: https://virtual.sepolia.eu.rpc.tenderly.co/f2a1df08-f808-4054-b224-26e38d834311
Chain ID: 99911155111
Currency Symbol: ETH
Block Explorer: (opcional)
```

## 📝 Después del Deploy

1. **Actualizar la Dirección**
   - Edita `src/config/contract.ts`
   - Reemplaza la dirección de ejemplo con la real

2. **Verificar la Conexión**
   - Recarga la aplicación
   - El status debería cambiar de "Error" a mostrar estadísticas del contrato

3. **Autorizar Emisores** (Opcional)
   - Como owner del contrato, puedes autorizar otras direcciones como emisores
   - Usa la función `authorizeIssuer` del contrato

## � Cómo Obtener ETH de Prueba en Tenderly

### Método 1: Desde Tenderly Dashboard
1. **Ve a "Wallets" en el menú lateral**
2. **Busca tu dirección de MetaMask**
3. **Haz clic en "Fund" o "Add Balance"**
4. **Agregar 1-5 ETH** (es gratis, es testnet)

### Método 2: Si no aparece tu wallet
1. **Ve a "Simulator"**
2. **Crea una simulación simple**
3. **En "From", pon tu dirección de MetaMask**
4. **Esto debería crear la wallet automáticamente**

### Método 3: Transfer desde otra cuenta
1. **Si tienes otra cuenta con fondos en Tenderly**
2. **Haz una transferencia a tu MetaMask**

## 🐛 Troubleshooting Específico

### ❌ "Insufficient funds" en Remix
- **Problema:** Tu wallet no tiene ETH
- **Solución:** Ve a Tenderly → Wallets → Fund tu dirección

### ❌ "Network mismatch" en MetaMask  
- **Problema:** MetaMask no está en la red correcta
- **Solución:** Verifica Chain ID: `99911155111`

### ❌ "Contract not found" después del deploy
- **Problema:** La dirección no se actualiza correctamente
- **Solución:** 
  1. Copia la dirección exacta de Remix
  2. Actualiza `src/config/contract.ts`
  3. Reinicia la aplicación (npm run dev)

### ❌ "Transaction failed" al desplegar
- **Problema:** Gas insuficiente o red incorrecta
- **Solución:**
  1. Aumenta el gas limit en MetaMask
  2. Verifica que estés en la red correcta

## 📞 Contacto
Si tienes problemas con el deploy, comparte:
1. La dirección de tu wallet
2. El error específico que recibes
3. Screenshots de la consola del navegador