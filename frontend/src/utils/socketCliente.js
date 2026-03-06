import { io } from 'socket.io-client';

/**
 * CONFIGURACIÓN DEL CLIENTE SOCKET.IO
 */

let socket = null;

/**
 * Obtiene o crea la conexión única de Socket.IO con el servidor.
 * @param {string} token - Token JWT para autenticación del socket.
 * @returns {Socket} La instancia activa del socket.
 */
export function getSocket(token) {
  if (!socket) {
    // Inicialización del socket si no existe
    socket = io(
      typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000') : '',
      {
        autoConnect: true,
        auth: { token }, // Enviamos las credenciales en el saludo inicial
      }
    );
  } else if (token && socket.auth?.token !== token) {
    // Si el token ha cambiado (login/logout), actualizamos y reconectamos
    socket.auth = { token };
    if (socket.connected) {
      socket.disconnect();
      socket.connect();
    }
  }

  return socket;
}


