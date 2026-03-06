import express from 'express';
import { green } from 'colorette';
import conectarBD from './bd/conectarBD.js';
import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import dotenv from 'dotenv';
dotenv.config();

import Usuario from './bd/modelos/Usuario.js';
import { setIO } from './socket.js';
import { limitadorGlobal } from './middleware/rateLimiter.js';

/**
 * CONFIGURACIÓN DE EXPRESS
 */
const app = express();
app.set('trust proxy', 1); // Necesario para entornos detras de proxy como Render/Heroku
app.use(limitadorGlobal); // Prevención de ataques DoS y fuerza bruta

// Conexión a MongoDB
conectarBD();

const PORT = process.env.PORT || 3000;

/**
 * REGISTRO DE RUTAS
 */
import apiRutas from './rutas/api.js';
import authRutas from './rutas/auth.js';
import publicacionesRutas from './rutas/publicaciones.js';
import comentariosRutas from './rutas/comentarios.js';
import seguimientoRutas from './rutas/seguimiento.js';
import notificacionesRutas from './rutas/notificaciones.js';
import busquedaRutas from './rutas/busqueda.js';
import perfilRutas from './rutas/perfil.js';
import mensajesRutas from './rutas/mensajes.js';
import bloqueoRutas from './rutas/bloqueo.js';
import modRutas from './rutas/mod.js';
import adminRutas from './rutas/admin.js';

app.use(express.json());
app.use('/api', apiRutas);
app.use('/api/usuarios', authRutas);
app.use('/api/publicaciones', publicacionesRutas);
app.use('/api/comentarios', comentariosRutas);
app.use('/api/seguimiento', seguimientoRutas);
app.use('/api/notificaciones', notificacionesRutas);
app.use('/api/busqueda', busquedaRutas);
app.use('/api/perfil', perfilRutas);
app.use('/api/mensajes', mensajesRutas);
app.use('/api/bloqueo', bloqueoRutas);
app.use('/api/mod', modRutas);
app.use('/api/admin', adminRutas);

/**
 * SERVIDO DE ARCHIVOS ESTÁTICOS Y MULTIMEDIA
 */
app.use('/publicaciones', express.static(path.join(__dirname, '../frontend/public/publicaciones')));
app.use('/fotos_de_perfil', express.static(path.join(__dirname, '../frontend/public/fotos_de_perfil')));

// Servir la aplicación de frontend (React/Next dist)
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Redirección para Single Page Application (SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist', 'index.html'));
});

/**
 * CONFIGURACIÓN DEL SERVIDOR Y SOCKET.IO
 */
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Guardar instancia global para usarla en controladores externos
setIO(io);

/**
 * MIDDLEWARE DE AUTENTICACIÓN PARA SOCKETS
 * Valida el JWT antes de permitir la conexión al canal de tiempo real.
 */
io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      (socket.handshake.headers.authorization || '').replace('Bearer ', '');

    if (!token) return next(new Error('No autorizado: falta token'));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const usuario = await Usuario.findById(decoded.id).select('nombre avatar');

    if (!usuario) return next(new Error('No autorizado: usuario no encontrado'));

    socket.usuario = usuario;
    next();
  } catch (error) {
    next(new Error('No autorizado: token inválido'));
  }
});

/**
 * GESTIÓN DE EVENTOS DE SOCKET
 */
io.on('connection', (socket) => {
  // Manejo de salas (Rooms) para chats privados o grupales
  socket.on('joinConversation', async (conversacionId) => {
    if (!conversacionId) return;
    socket.join(conversacionId.toString());
  });

  socket.on('leaveConversation', (conversacionId) => {
    if (!conversacionId) return;
    socket.leave(conversacionId.toString());
  });
});

/**
 * ARRANQUE DEL SERVIDOR
 */
httpServer.listen(PORT, () => {
  console.log(green(`🚀 Servidor en marcha en http://localhost:${PORT}`));
});
