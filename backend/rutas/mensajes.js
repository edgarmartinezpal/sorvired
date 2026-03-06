import express from 'express';
import proteger from '../middleware/auth.js';
import Conversacion from '../bd/modelos/Conversacion.js';
import Mensaje from '../bd/modelos/Mensaje.js';
import Usuario from '../bd/modelos/Usuario.js';
import { getIO } from '../socket.js';
import { limitadorMensajes } from '../middleware/rateLimiter.js';
import { esAdmin } from '../middleware/rolMiddleware.js';
import { restringirBloqueadoMod } from '../middleware/modMiddleware.js';
import { uploadMensaje } from '../middleware/upload.js';
import { borrarArchivo } from '../utils/archivoUtils.js';

const router = express.Router();

/**
 * @route GET /api/mensajes/no-leidos
 * @desc Obtiene el conteo total de mensajes nuevos para el usuario.
 */
router.get('/no-leidos', proteger, async (req, res) => {
  try {
    const count = await Mensaje.countDocuments({
      leidoPor: { $ne: req.usuario._id },
      remitente: { $ne: req.usuario._id },
      conversacion: {
        $in: await Conversacion.find({ participantes: req.usuario._id }).distinct('_id'),
      },
    });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener no leídos', error: error.message });
  }
});

/**
 * @route GET /api/mensajes/conversaciones
 * @desc Lista todos los chats activos del usuario, ordenados por actividad reciente.
 */
router.get('/conversaciones', proteger, async (req, res) => {
  try {
    const conversaciones = await Conversacion.find({
      participantes: req.usuario._id,
    })
      .sort({ ultimaActividad: -1, updatedAt: -1 })
      .populate('participantes', 'nombre avatar bloqueadoMod');

    const conversacionesConUltimo = await Promise.all(
      conversaciones.map(async (conv) => {
        const ultimoMensaje = await Mensaje.findOne({
          conversacion: conv._id,
        })
          .sort({ createdAt: -1 })
          .populate('remitente', 'nombre avatar')
          .populate('publicacionCompartida', 'texto archivos autor');

        // Cálculo de mensajes pendientes de leer en este hilo específico
        const noLeidos = await Mensaje.countDocuments({
          conversacion: conv._id,
          remitente: { $ne: req.usuario._id },
          leidoPor: { $ne: req.usuario._id },
        });

        return {
          ...conv.toObject(),
          ultimoMensaje: ultimoMensaje ? ultimoMensaje.toObject() : null,
          noLeidos,
        };
      })
    );

    res.json(conversacionesConUltimo);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener conversaciones', error: error.message });
  }
});

/**
 * @route POST /api/mensajes/conversaciones
 * @desc Crea un nuevo chat. Si ya existe un chat 1:1, lo devuelve en lugar de crear uno nuevo.
 */
router.post('/conversaciones', proteger, restringirBloqueadoMod, async (req, res) => {
  try {
    let { participantes, esGrupo, nombreGrupo } = req.body || {};

    if (!Array.isArray(participantes)) participantes = [];

    const miId = req.usuario._id.toString();
    if (!participantes.map(String).includes(miId)) participantes.push(miId);

    participantes = [...new Set(participantes.map(String))];

    if (participantes.length < 2) {
      return res.status(400).json({ mensaje: 'Una conversación necesita al menos 2 participantes' });
    }

    esGrupo = !!esGrupo;

    // Lógica para conversaciones privadas (1:1)
    if (!esGrupo && participantes.length === 2) {
      const otroId = participantes.find(id => id !== req.usuario._id.toString());
      if (otroId) {
        const soyMiembroStaff = req.usuario.rols && (req.usuario.rols.includes('mod') || req.usuario.rols.includes('admin') || req.usuario.rols.includes('creador'));
        if (!soyMiembroStaff) {
          const otroUsuario = await Usuario.findById(otroId).select('bloqueadoMod').lean();
          if (otroUsuario?.bloqueadoMod) {
            return res.status(403).json({ mensaje: 'Este usuario ha sido bloqueado por moderación.', bloqueadoMod: true });
          }
        }
      }

      const existente = await Conversacion.findOne({
        esGrupo: false,
        participantes: { $all: participantes, $size: 2 },
      }).populate('participantes', 'nombre avatar bloqueadoMod');

      if (existente) return res.status(200).json(existente);
    }

    const conversacion = await Conversacion.create({
      participantes,
      esGrupo,
      nombreGrupo: esGrupo ? nombreGrupo || '' : '',
      creador: req.usuario._id,
      ultimaActividad: new Date(),
    });

    const conversacionPopulada = await Conversacion.findById(conversacion._id).populate(
      'participantes',
      'nombre avatar bloqueadoMod'
    );

    res.status(201).json(conversacionPopulada);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al crear conversación', error: error.message });
  }
});

/**
 * Función interna para manejar la paginación de mensajes en un hilo.
 */
async function obtenerMensajesPaginados(conversacionId, pagina = 1, limite = 20) {
  const skip = (parseInt(pagina, 10) - 1) * parseInt(limite, 10);

  const [mensajes, total] = await Promise.all([
    Mensaje.find({ conversacion: conversacionId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limite, 10))
      .populate('remitente', 'nombre avatar')
      .populate({
        path: 'publicacionCompartida',
        select: 'texto archivos autor',
        populate: { path: 'autor', select: 'nombre' },
      })
      .populate({
        path: 'respuestaA',
        select: 'texto archivos remitente',
        populate: { path: 'remitente', select: 'nombre avatar' }
      }),
    Mensaje.countDocuments({ conversacion: conversacionId }),
  ]);

  return {
    mensajes: mensajes.reverse(), // Se invierte para mostrar orden cronológico en el chat
    paginaActual: parseInt(pagina, 10),
    totalPaginas: Math.ceil(total / parseInt(limite, 10)) || 1,
    total,
  };
}

/**
 * @route GET /api/mensajes/conversaciones/:id
 * @desc Obtiene los metadatos de un chat y el primer bloque de mensajes.
 */
router.get('/conversaciones/:id', proteger, async (req, res) => {
  try {
    const conversacion = await Conversacion.findById(req.params.id).populate(
      'participantes',
      'nombre avatar bloqueadoMod'
    );

    if (!conversacion) return res.status(404).json({ mensaje: 'Conversación no encontrada' });

    if (!conversacion.participantes.some((p) => p._id.toString() === req.usuario._id.toString())) {
      return res.status(403).json({ mensaje: 'No tienes acceso a esta conversación' });
    }

    const { pagina = 1, limite = 20 } = req.query;
    const datosMensajes = await obtenerMensajesPaginados(conversacion._id, pagina, limite);

    res.json({ conversacion, ...datosMensajes });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener la conversación', error: error.message });
  }
});

/**
 * @route GET /api/mensajes/conversaciones/:id/mensajes
 * @desc Endpoint específico para carga infinita de mensajes previos.
 */
router.get('/conversaciones/:id/mensajes', proteger, async (req, res) => {
  try {
    const conversacion = await Conversacion.findById(req.params.id);
    if (!conversacion) return res.status(404).json({ mensaje: 'Conversación no encontrada' });

    if (!conversacion.participantes.some((p) => p.toString() === req.usuario._id.toString())) {
      return res.status(403).json({ mensaje: 'No tienes acceso a esta conversación' });
    }

    const { pagina = 1, limite = 20 } = req.query;
    const datosMensajes = await obtenerMensajesPaginados(conversacion._id, pagina, limite);

    res.json(datosMensajes);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener mensajes', error: error.message });
  }
});

/**
 * @route POST /api/mensajes/conversaciones/:id/mensajes
 * @desc Envía un mensaje (texto y/o archivos). Emite evento socket 'nuevoMensaje'.
 */
router.post('/conversaciones/:id/mensajes', proteger, restringirBloqueadoMod, uploadMensaje.array('archivos', 4), limitadorMensajes, async (req, res) => {
  try {
    const conversacion = await Conversacion.findById(req.params.id);
    if (!conversacion) return res.status(404).json({ mensaje: 'Conversación no encontrada' });

    if (!conversacion.participantes.some((p) => p.toString() === req.usuario._id.toString())) {
      return res.status(403).json({ mensaje: 'No tienes acceso a esta conversación' });
    }

    // Validación de seguridad para usuarios bloqueados por moderación
    const soyStaff = req.usuario.rols && (req.usuario.rols.includes('mod') || req.usuario.rols.includes('admin') || req.usuario.rols.includes('creador'));
    if (!soyStaff) {
      const otrosParticipantesIds = conversacion.participantes.filter(p => p.toString() !== req.usuario._id.toString());
      const otrosParticipantes = await Usuario.find({ _id: { $in: otrosParticipantesIds } }).select('bloqueadoMod').lean();
      if (otrosParticipantes.some(p => p.bloqueadoMod)) {
        return res.status(403).json({ mensaje: 'No puedes enviar mensajes a un usuario bloqueado por moderación.', bloqueadoMod: true });
      }
    }

    const texto = (req.body?.texto || '').trim();
    const respuestaA = req.body?.respuestaA || null;

    if (!texto && (!req.files || req.files.length === 0)) {
      return res.status(400).json({ mensaje: 'El mensaje debe tener texto o archivos multimedia' });
    }

    // Clasificación de adjuntos
    const archivos = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        let tipo = 'imagen';
        if (file.mimetype.startsWith('video/')) tipo = 'video';
        if (file.mimetype.startsWith('audio/')) tipo = 'audio';

        archivos.push({
          url: `/mensajes/${file.filename}`,
          tipo,
          nombre: file.originalname
        });
      });
    }

    const mensaje = await Mensaje.create({
      conversacion: conversacion._id,
      remitente: req.usuario._id,
      texto,
      archivos,
      respuestaA,
      leidoPor: [req.usuario._id],
    });

    conversacion.ultimaActividad = new Date();
    await conversacion.save();

    const mensajePopulado = await Mensaje.findById(mensaje._id)
      .populate('remitente', 'nombre avatar')
      .populate({
        path: 'respuestaA',
        select: 'texto archivos remitente',
        populate: { path: 'remitente', select: 'nombre avatar' }
      });

    const io = getIO();
    if (io) io.to(conversacion._id.toString()).emit('nuevoMensaje', mensajePopulado);

    res.status(201).json(mensajePopulado);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al enviar mensaje', error: error.message });
  }
});

/**
 * @route PATCH /api/mensajes/conversaciones/:convId/mensajes/:id
 * @desc Edita un mensaje enviado previamente.
 */
router.patch('/conversaciones/:convId/mensajes/:id', proteger, restringirBloqueadoMod, async (req, res) => {
  try {
    const mensaje = await Mensaje.findById(req.params.id);
    if (!mensaje) return res.status(404).json({ mensaje: 'Mensaje no encontrado' });
    if (mensaje.remitente.toString() !== req.usuario._id.toString()) {
      return res.status(403).json({ mensaje: 'Solo puedes editar tus propios mensajes' });
    }

    const texto = (req.body?.texto || '').trim();
    if (!texto) return res.status(400).json({ mensaje: 'El texto no puede estar vacío' });

    mensaje.texto = texto;
    mensaje.editado = true;
    await mensaje.save();

    const mensajePopulado = await Mensaje.findById(mensaje._id).populate('remitente', 'nombre avatar');

    const io = getIO();
    if (io) io.to(req.params.convId).emit('mensajeEditado', mensajePopulado);

    res.json(mensajePopulado);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al editar mensaje', error: error.message });
  }
});

/**
 * @route DELETE /api/mensajes/conversaciones/:convId/mensajes/:id
 * @desc Borra un mensaje y sus archivos físicos.
 */
router.delete('/conversaciones/:convId/mensajes/:id', proteger, restringirBloqueadoMod, async (req, res) => {
  try {
    const mensaje = await Mensaje.findById(req.params.id);
    if (!mensaje) return res.status(404).json({ mensaje: 'Mensaje no encontrado' });
    if (mensaje.remitente.toString() !== req.usuario._id.toString()) {
      return res.status(403).json({ mensaje: 'Solo puedes eliminar tus propios mensajes' });
    }

    if (mensaje.archivos && mensaje.archivos.length > 0) {
      for (const arc of mensaje.archivos) await borrarArchivo(arc.url);
    }

    await mensaje.deleteOne();

    const io = getIO();
    if (io) io.to(req.params.convId).emit('mensajeEliminado', { _id: req.params.id, conversacion: req.params.convId });

    res.json({ mensaje: 'Mensaje eliminado' });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al eliminar mensaje', error: error.message });
  }
});

/**
 * @route PATCH /api/mensajes/conversaciones/:id/leer
 * @desc Marca todos los mensajes de un hilo como leídos por el usuario actual.
 */
router.patch('/conversaciones/:id/leer', proteger, async (req, res) => {
  try {
    const conversacionId = req.params.id;

    await Mensaje.updateMany(
      {
        conversacion: conversacionId,
        remitente: { $ne: req.usuario._id },
        leidoPor: { $ne: req.usuario._id },
      },
      {
        $addToSet: { leidoPor: req.usuario._id },
      }
    );

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al marcar como leído', error: error.message });
  }
});

/**
 * @route GET /api/mensajes/admin/usuario/:id/conversaciones
 * @desc Inspección administrativa de los chats de un usuario.
 */
router.get('/admin/usuario/:id/conversaciones', proteger, esAdmin, async (req, res) => {
  try {
    const usuarioId = req.params.id;

    const conversaciones = await Conversacion.find({ participantes: usuarioId })
      .sort({ ultimaActividad: -1, updatedAt: -1 })
      .populate('participantes', 'nombre avatar bloqueadoMod rols');

    const conversacionesEnriquecidas = await Promise.all(
      conversaciones.map(async (conv) => {
        const ultimoMensaje = await Mensaje.findOne({ conversacion: conv._id })
          .sort({ createdAt: -1 })
          .populate('remitente', 'nombre avatar');

        return { ...conv.toObject(), ultimoMensaje: ultimoMensaje?.toObject() || null, noLeidos: 0 };
      })
    );

    res.json(conversacionesEnriquecidas);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener conversaciones del usuario', error: error.message });
  }
});

/**
 * @route GET /api/mensajes/admin/conversacion/:id/mensajes
 * @desc Inspección administrativa de los mensajes dentro de un chat específico.
 */
router.get('/admin/conversacion/:id/mensajes', proteger, esAdmin, async (req, res) => {
  try {
    const { pagina = 1, limite = 25 } = req.query;
    const conversacion = await Conversacion.findById(req.params.id)
      .populate('participantes', 'nombre avatar bloqueadoMod rols');

    if (!conversacion) return res.status(404).json({ mensaje: 'Conversación no encontrada' });

    const datosMensajes = await obtenerMensajesPaginados(conversacion._id, pagina, limite);
    res.json({ conversacion, ...datosMensajes });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener mensajes', error: error.message });
  }
});

export default router;

