// SPDX-License-Identifier: MIT
// demotración de hola mundo
pragma solidity ^0.8.20;

contract HolaMundo {
    string public mensaje = "Hola Blockchain";

    function cambiarMensaje(string memory _nuevoMensaje) public {
        mensaje = _nuevoMensaje;
    }
}
