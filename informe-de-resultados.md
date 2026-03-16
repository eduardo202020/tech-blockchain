
> **UNIVERSIDAD** **NACIONAL** **DE** **INGENIERÍA**
>
> OFICINA DE TECNOLOGÍAS DE INFORMACIÓN
>
> SUSTENTO DE ACTIVIDADES REALIZADAS



> LIMA - DICIEMBRE 2025
>
> INFORME DE RESULTADOS
>
> Proyecto Blockchain Universitario
>
> Autores: Edson Antonio Vasquez Palacios, Javier Alejandro Arteaga
> Gonzales Herramienta principal: Go-Ethereum (Geth 1.12.2)

1\. Introducción

El presente informe de resultados describe la configuración,
implementación y validación de una red blockchain privada basada en
Ethereum, desarrollada como parte del proyecto universitario. La red fue
configurada utilizando el mecanismo de consenso Proof of Authority
(PoA), el cual permite una operación eficiente y de bajo consumo
energético al emplear validadores previamente autorizados.

Esta fase del proyecto tuvo como finalidad comprobar el funcionamiento
de la infraes-tructura blockchain, validar la conectividad entre nodos y
verificar la correcta producción de bloques, sentando las bases para el
desarrollo posterior de contratos inteligentes.

2\. Objetivos

2.1. Objetivo General

Implementar y validar una red Ethereum privada utilizando consenso Proof
of Authority (PoA) en un entorno controlado.

2.2. Objetivos Específicos

> Configurar nodos Ethereum independientes como validadores.
>
> Establecer comunicación peer-to-peer entre los nodos.
>
> Verificar la producción continua de bloques bajo PoA.
>
> Obtener métricas básicas de funcionamiento de la red.
>
> Preparar la infraestructura para futuras pruebas con contratos
> inteligentes.
>
> 1

3\. Metodología

La implementación se realizó en un entorno Linux utilizando el cliente
Go-Ethereum (Geth) versión 1.12.2. Esta versión fue seleccionada debido
a que mantiene soporte nati-vo para redes Proof of Authority basadas en
el algoritmo Clique, a diferencia de versiones posteriores que priorizan
exclusivamente Proof of Stake.

Se configuraron dos nodos Ethereum con directorios de datos
independientes, cada uno asociado a una cuenta Ethereum utilizada como
validador. La red fue inicializada a partir de un archivo génesis común
que define el consenso PoA, el conjunto de validadores autorizados y el
tiempo de generación de bloques.

Posteriormente, los nodos fueron ejecutados en puertos diferenciados y
conectados ma-nualmente mediante sus identificadores enode, activándose
la firma de bloques mediante el comando miner.start().

4\. Resultados

En esta sección se presentan los resultados obtenidos durante la
implementación y ejecu-ción de la red blockchain privada basada en
Ethereum bajo el mecanismo de consenso Proof of Authority (PoA). Los
resultados se sustentan en observaciones directas realizadas durante la
ejecución de los nodos y la inspección de los bloques generados. Los
valores específicos se obtuvieron desde la consola del cliente
Go-Ethereum (Geth) y pueden ser replicados siguiendo la metodología
descrita.

4.1. Resultados a nivel de nodos

La red blockchain fue implementada utilizando 2 nodos Ethereum
independientes, ejecu-tados de manera simultánea en un entorno local.
Cada nodo fue configurado con su propio directorio de datos y una cuenta
Ethereum asociada, permitiendo su operación como valida-dor autorizado
dentro del consenso Proof of Authority.

Las direcciones públicas correspondientes a los nodos validadores
utilizados durante la ejecución fueron:

> Nodo 1 (Validador): 0xf7d8b327edc6a3f98ddfee44954fc3697943498f
>
> Nodo 2 (Validador): 0xfdf907adc7dda055ed7c56e94d844cd7034a3339

Estas direcciones fueron incluídas explícitamente en el archivo
genesis.json, dentro del campo extraData, habilitando su participación
en la firma de bloques bajo el mecanismo Proof of Authority.

> 2

4.1.1. Conectividad entre nodos

La conectividad de la red fue verificada desde la consola interactiva de
Geth mediante el comando:

> admin.addPeer("enode://225a222f...@127.0.0.1:30303")
>
> Desde el nodo 2, se puede verificar por el siguiente comando:
>
> clique.getSigners()

Este resultado confirma que los nodos se encuentran correctamente
conectados mediante el protocolo peer-to-peer de Ethereum. Para una red
con N nodos, un valor de net.peerCount = N-1 indica conectividad
completa.

4.1.2. Estado operativo de los nodos

Durante la ejecución de la red se verificó el estado operativo de los
nodos mediante el comando:

> eth.syncing
>
> El resultado observado fue:
>
> false

lo que indica que los nodos se encontraban completamente sincronizados y
operando de manera normal durante el periodo de prueba, sin procesos de
resincronización o pérdida de conectividad.

Este resultado confirma que los nodos se encuentran correctamente
conectados mediante el protocolo peer-to-peer de Ethereum. Para una red
con N nodos, un valor de net.peerCount = N-1 indica conectividad
completa.

4.2. Resultados a nivel de bloques

4.2.1. Producción de bloques

La producción de bloques fue evaluada mediante la observación del número
de bloque actual utilizando el comando:

> eth.blockNumber
>
> Durante el periodo de prueba se alcanzó una altura de bloque de:
>
> 50
>
> 3

Este resultado evidencia que la blockchain se encuentra activa y que los
nodos validadores están firmando bloques de manera continua.

> El tiempo promedio de generación de bloques observado fue de
> aproximadamente:
>
> 5 seg.
>
> valor que debe concordar con el parámetro period definido en el
> archivo génesis.

4.2.2. Metodología de medición del tiempo de bloque

El tiempo promedio de generación de bloques fue estimado observando el
incremento del número de bloque (eth.blockNumber) en intervalos de
tiempo conocidos. Para ello, se registró el número de bloque inicial y
final durante un intervalo temporal medido manualmente, permitiendo
estimar el tiempo promedio de generación de bloque como:

> ∆t ≈ ∆tobservado bloques

El valor obtenido fue consistente con el parámetro period definido en el
archivo génesis, validando la correcta configuración temporal del
consenso Proof of Authority.

4.2.3. Identificación del firmante del bloque

Para verificar el funcionamiento del consenso Proof of Authority, se
inspeccionaron blo-ques individuales mediante el comando:

> eth.getBlock(n)
>
> donde n representa el número de bloque a inspeccionar.

Del análisis de los bloques se obtuvo que el campo miner corresponde a
la dirección del nodo validador que firmó el bloque. A modo de
evidencia, se registraron los siguientes ejemplos:

> Bloque 24 firmado por: 0xf7d8b327edc6a3f98ddfee4...
>
> Bloque 25 firmado por: 0xfdf907adc7dda055ed7c56e...

La alternancia de direcciones firmantes en bloques consecutivos confirma
la participación activa de múltiples validadores y descarta la
existencia de un único nodo firmante.

> 4

4.2.4. Campos relevantes del bloque

> Del análisis de los bloques generados se verificaron los siguientes
> campos relevantes:
>
> miner: corresponde a la dirección del validador firmante.
>
> dificulty: valor observado = 1, característico de redes PoA.
>
> nonce: valor observado = 0x0000000000000000, el cual no representa
> minería compu-tacional.
>
> extraData: contiene la firma criptográfica asociada al consenso
> Clique.

Estos campos permiten distinguir claramente el consenso Proof of
Authority de mecanis-mos basados en Proof of Work.

4.2.5. Evidencia del consenso Proof of Authority

A partir de los campos observados en los bloques generados, se confirma
que la red opera bajo un esquema Proof of Authority y no bajo Proof of
Work. En particular:

> El campo miner identifica directamente al validador firmante.
>
> El campo difficulty permanece constante y no depende de competencia
> computacio-nal.
>
> No se observa variación asociada a resolución de acertijos
> criptográficos.

Estas características son consistentes con un consenso basado en
validadores autorizados, donde la creación de bloques no depende de
capacidad computacional sino de identidad y autorización previa.

4.3. Resumen cuantitativo de resultados

En la Tabla 1 se presenta un resumen de los principales parámetros
obtenidos durante la ejecución, los cuales pueden ser replicados
siguiendo la metodología descrita.

> 5
>
> Cuadro 1: Resultados experimentales de la red Ethereum PoA
>
> Parámetro
>
> Número de nodos Validadores configurados Conectividad P2P Altura de
> bloque
>
> Tiempo promedio de bloque Firmantes de bloques Consenso PoW

Valor observado

> 2 2
>
> 1 peer por nodo 25
>
> 5 seg. Nodo 1 y Nodo 2
>
> No
>
> Cómo se obtiene

Procesos Geth activos Direcciones Ethereum net.peerCount eth.blockNumber
Observación temporal eth.getBlock()

> PoA (Proof of Authority)

4.4. Validación de los resultados

Los resultados obtenidos permiten validar que la red blockchain privada
implementa-da opera correctamente bajo el consenso Proof of Authority.
La conectividad entre nodos, la producción continua de bloques y la
identificación explícita de los validadores firmantes evidencian el
cumplimiento de los objetivos planteados para esta fase del proyecto.

La infraestructura desarrollada, basada en el cliente Go-Ethereum (Geth)
versión 1.12.2, mantiene compatibilidad completa con la Ethereum Virtual
Machine (EVM), lo que per-mite su replicación y extensión en fases
posteriores orientadas al despliegue de contratos inteligentes.

5\. Conclusiones

Se logró implementar y validar exitosamente una red Ethereum privada
basada en Proof of Authority, cumpliéndose los objetivos planteados para
esta fase del proyecto. Los resultados obtenidos evidencian que la red
es funcional, estable y eficiente, con producción continua de bloques y
correcta participación de los validadores autorizados.

Asimismo, el uso de Geth 1.12.2 permitió mantener compatibilidad con la
Ethereum Virtual Machine, garantizando la posibilidad de extender el
proyecto hacia el despliegue de contratos inteligentes en fases
posteriores.

6\. Recomendaciones y Trabajo Futuro

Se recomienda ampliar el número de nodos validadores para evaluar
tolerancia a fallos, así como implementar contratos inteligentes para
validar el funcionamiento de la EVM sobre la red PoA. En fases futuras,
también se podría evaluar la migración a mecanismos PoA más modernos
manteniendo la compatibilidad con Ethereum.

> 6

7\. Anexos

Como anexo se pueden incluir capturas de pantalla de la consola Geth,
comandos ejecu-tados y fragmentos del archivo génesis utilizados durante
la implementación.

> Comando net.peerCount.
>
> \> net.peerCount 1
>
> Comando eth.blockNumber.
>
> \> eth.blockNumber 25
>
> Comando eth.getBlock() mostrando el campo miner.
>
> \> eth.getBlock(25).miner "0xfdf907adc7dda055ed7c56e94d844cd7034a3339"
>
> \> eth.getBlock(24).miner "0xf7d8b327edc6a3f98ddfee44954fc3697943498f"
>
> Comando admin.nodeInfo.enode para obtener el identificador enode del
> nodo.
>
> \> admin.nodeInfo.enode
> "enode://225a222ffbb6c22b1a2f302633f81fb9a964753d
> 706887361997f0fd723fadbd9f4aa73414ee1cb7d9e3cea5e
> c300cad2c9cb0e600467241e5ff2012d0611da0@127.0.0.1:30303"
>
> Comando admin.addPeer() para conectar el Nodo 2 al Nodo 1.
>
> \> admin.addPeer("enode://225a222ffbb6c22b1a2f302633f8
> 1fb9a964753d706887361997f0fd723fadbd9f4aa73414ee1cb7d
> 9e3cea5ec300cad2c9cb0e600467241e5ff2012d0611da0@127.0.0.1:30303") true
>
> Comando admin.peers para verificar los nodos conectados.
>
> 7
>
> \> admin.peers \[{
>
> caps: \["eth/66", "eth/67", "eth/68", "snap/1"\],
>
> id:
> "301d742650562af22c48fa7932fb71e6d88b024ba76ab059379749bee5ab646b",
> name: "Geth/v1.12.2-stable-bed84606/linux-amd64/go1.20.7",
>
> network: { inbound: true,
>
> localAddress: "127.0.0.1:30303", remoteAddress: "127.0.0.1:45204",
> static: false,
>
> trusted: false },
>
> protocols: { eth: { version: 68 }, snap: { version: 1 } } }\]
>
> Comando net.peerCount para confirmar conectividad P2P.
>
> \> net.peerCount 1
>
> Comando eth.syncing para verificar estado de sincronización.
>
> \> eth.syncing false
>
> Comando eth.blockNumber para obtener la altura actual de la cadena.
>
> \> eth.blockNumber 25
>
> Comando clique.getSigners() para listar validadores autorizados.
>
> \> clique.getSigners() \[
>
> "0xf7d8b327edc6a3f98ddfee44954fc3697943498f",
> "0xfdf907adc7dda055ed7c56e94d844cd7034a3339"
>
> \]
>
> Comando clique.propose() para proponer al Nodo 2 como validador.
>
> 8
>
> \> clique.propose("0xfdf907adc7dda055ed7c56e94d844cd7034a3339", true)
> true
>
> Comando eth.accounts para verificar la cuenta cargada en el nodo.
>
> \> eth.accounts \["0xf7d8b327edc6a3f98ddfee44954fc3697943498f"\]
>
> Comando miner.setEtherbase() para establecer la dirección de sellado.
>
> \> miner.setEtherbase("0xf7d8b327edc6a3f98ddfee44954fc3697943498f")
> true
>
> Comando personal.unlockAccount() para desbloquear la cuenta del
> validador.
>
> \> personal.unlockAccount("0xf7d8b327edc6a3f9
> 8ddfee44954fc3697943498f", "uni1", 3600) true
>
> 9
