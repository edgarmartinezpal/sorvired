/**
 * ALMACÉN GLOBAL DE LA INSTANCIA DE SOCKET.IO
 * Este módulo permite acceder al servidor de sockets desde cualquier ruta o controlador
 * sin necesidad de pasar el objeto 'io' por parámetros.
 */

let ioInstance = null;

/**
 * @desc Establece la instancia global de Socket.io.
 */
export const setIO = (io) => {
  ioInstance = io;
};

/**
 * @desc Recupera la instancia global de Socket.io.
 */
export const getIO = () => ioInstance;

