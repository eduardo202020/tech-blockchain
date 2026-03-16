// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title Registros
 * @dev Muestra el uso de Structs, Arrays y Mappings para manejar datos más complejos.
 */
contract Registros {
    
    // DEFINICIÓN DE ESTRUCTURA
    // Permite agrupar diferentes tipos de datos.
    struct Usuario {
        string nombre;
        uint256 edad;
        bool activo;
    }

    // ARRAY (Lista)
    // Almacena una lista de usuarios. Puede crecer dinámicamente.
    Usuario[] public listaDeUsuarios;

    // MAPPING (Diccionario / Tabla Hash)
    // Asocia una dirección (address) con un nombre (string).
    // Es muy eficiente para búsquedas rápidas.
    mapping(address => string) public apodos;

    // Evento para notificar al exterior (frontend) que algo pasó
    event NuevoUsuarioRegistrado(string nombre, uint256 edad);

    /**
     * @dev Agrega un nuevo usuario a la lista (array).
     */
    function agregarUsuario(string memory _nombre, uint256 _edad) public {
        // En Solidity, las cadenas (string) en argumentos necesitan 'memory'
        
        // Creamos un nuevo usuario en memoria
        Usuario memory nuevoUsuario = Usuario({
            nombre: _nombre,
            edad: _edad,
            activo: true
        });

        // Lo agregamos al final del array
        listaDeUsuarios.push(nuevoUsuario);

        // Emitimos el evento
        emit NuevoUsuarioRegistrado(_nombre, _edad);
    }

    /**
     * @dev Asigna un apodo a la dirección que llama a la función.
     */
    function establecerApodo(string memory _apodo) public {
        apodos[msg.sender] = _apodo;
    }

    /**
     * @dev Obtiene la cantidad total de usuarios registrados.
     */
    function cantidadDeUsuarios() public view returns (uint256) {
        return listaDeUsuarios.length;
    }

    /**
     * @dev Obtiene un usuario específico por su índice en el array.
     *      Solidity a veces requiere devolver los campos del struct por separado en versiones antiguas,
     *      pero en modernas (0.8+) puede devolver el struct si el ABI lo soporta (usamos vista tupla aquí para compatibilidad).
     */
    function obtenerUsuario(uint256 _indice) public view returns (string memory, uint256, bool) {
        // Validamos que el índice exista
        require(_indice < listaDeUsuarios.length, "Indice fuera de rango");

        Usuario memory usuario = listaDeUsuarios[_indice];
        return (usuario.nombre, usuario.edad, usuario.activo);
    }
}
