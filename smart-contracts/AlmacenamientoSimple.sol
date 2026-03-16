// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title AlmacenamientoSimple
 * @dev Este contrato es un ejemplo básico para entender variables de estado y funciones.
 *      Muestra cómo guardar un valor en la blockchain y cómo leerlo.
 */
contract AlmacenamientoSimple {
    
    // VARIABLES DE ESTADO
    // Estas variables se guardan permanentemente en la blockchain.
    // 'uint256' es un entero sin signo de 256 bits (solo números positivos).
    uint256 public numeroFavorito;

    /**
     * @dev Función para guardar un nuevo número.
     * @param _nuevoNumero El número que queremos guardar.
     * 'public' significa que cualquiera puede llamar a esta función.
     */
    function guardar(uint256 _nuevoNumero) public {
        numeroFavorito = _nuevoNumero;
    }

    /**
     * @dev Función para leer el número guardado.
     * 'view' significa que la función solo lee datos pero no modifica nada (no gasta gas al llamarse externamente).
     * 'returns (uint256)' especifica qué tipo de dato devuelve la función.
     */
    function obtener() public view returns (uint256) {
        return numeroFavorito;
    }

    /**
     * @dev Función pura que realiza un cálculo sin leer ni escribir en la blockchain.
     * 'pure' significa que no accede a variables de estado.
     */
    function sumar(uint256 a, uint256 b) public pure returns (uint256) {
        return a + b;
    }
}
