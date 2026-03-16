// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title MiToken
 * @dev Un ejemplo simplificado de una criptomoneda (token ERC20 básico).
 *      Permite transferir "tokens" entre direcciones.
 */
contract MiToken {
    
    // Variables públicas
    string public nombre = "Mi Token Educativo";
    string public simbolo = "MTE";
    
    // El totalSupply es la cantidad total de monedas que existen
    uint256 public totalSupply;

    // Mapping para guardar el saldo de cada dirección
    // address (dirección de billetera) => uint256 (saldo)
    mapping(address => uint256) public balances;

    // Evento que se dispara cada vez que hay una transferencia
    event Transferencia(address indexed de, address indexed para, uint256 valor);

    /**
     * @dev Constructor: se ejecuta al inicio. 
     *      Le damos todos los tokens iniciales al creador del contrato.
     */
    constructor(uint256 _suministroInicial) {
        totalSupply = _suministroInicial;
        balances[msg.sender] = _suministroInicial;
    }

    /**
     * @dev Función para enviar tokens a otra persona.
     */
    function transferir(address _destinatario, uint256 _cantidad) public returns (bool) {
        // 1. Verificamos que quien envía tenga saldo suficiente
        require(balances[msg.sender] >= _cantidad, "Saldo insuficiente");

        // 2. Restamos del remitente
        balances[msg.sender] -= _cantidad;

        // 3. Sumamos al destinatario
        balances[_destinatario] += _cantidad;

        // 4. Emitimos el evento de transferencia
        emit Transferencia(msg.sender, _destinatario, _cantidad);

        return true;
    }

    /**
     * @dev Función para consultar el saldo de cualquier dirección.
     *      (Aunque la variable 'balances' es public y crea un getter automático,
     *      esta función es explícita para aprender).
     */
    function consultarSaldo(address _cuenta) public view returns (uint256) {
        return balances[_cuenta];
    }
}
