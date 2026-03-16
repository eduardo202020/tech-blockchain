// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title Contador
 * @dev Ejemplo de gestión de estado, constructor y control de acceso básico.
 */
contract Contador {
    
    // Variable para llevar la cuenta
    int256 public cuenta; // Usamos 'int256' para permtir números negativos si quisiéramos
    
    // Dirección del dueño del contrato (quien lo desplegó)
    address public dueno;

    /**
     * @dev El constructor se ejecuta UNA SOLA VEZ al desplegar el contrato.
     */
    constructor() {
        dueno = msg.sender; // 'msg.sender' es la dirección de quien ejecuta la función
        cuenta = 0;
    }

    /**
     * @dev Un 'modifier' se usa para cambiar el comportamiento de las funciones.
     *      Aquí lo usamos para restringir el acceso.
     */
    modifier soloDueno() {
        require(msg.sender == dueno, "Solo el dueno puede llamar esta funcion");
        _; // El guion bajo indica donde sigue la ejecución de la función original
    }

    /**
     * @dev Incrementa la cuenta en 1.
     *      Cualquiera puede llamar a esta función.
     */
    function incrementar() public {
        cuenta += 1;
    }

    /**
     * @dev Decrementa la cuenta en 1.
     */
    function decrementar() public {
        cuenta -= 1;
    }

    /**
     * @dev Resetea la cuenta a 0.
     *      Solo el dueño puede llamar a esta función gracias al modificador 'soloDueno'.
     */
    function resetear() public soloDueno {
        cuenta = 0;
    }
}
