import express from 'express';
import Publicacion from '../bd/modelos/Publicacion.js';
import Comentario from '../bd/modelos/Comentario.js';
import Notificacion from '../bd/modelos/Notificacion.js';
import Usuario from '../bd/modelos/Usuario.js';
import Conversacion from '../bd/modelos/Conversacion.js';
import Mensaje from '../bd/modelos/Mensaje.js';
import proteger from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();
import { getIO } from '../socket.js';
import { limitadorPublicaciones, limitadorAcciones } from '../middleware/rateLimiter.js';
import { restringirBloqueadoMod } from '../middleware/modMiddleware.js';
import { borrarArchivo } from '../utils/archivoUtils.js';
import { procesarTranscripcionSegundoPlano } from '../utils/transcripcionUtils.js';
import path from 'path';

const router = express.Router();

/**
 * Middleware de autenticación opcional.
 * Permite que el feed sea accesible para invitados, pero personalizado para usuarios logueados.
 */
const authOpcional = async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.usuario = await Usuario.findById(decoded.id).select('-contrasena');
        } catch (error) {
            // Token inválido, continuar como invitado
        }
    }
    next();
};

/**
 * @route POST /api/publicaciones
 * @desc Crea una nueva publicación con soporte multimedia (imagen, vídeo o audio).
 * @access Privado (JWT, Sin Bloqueo Mod, Con Límite)
 */
router.post('/', proteger, restringirBloqueadoMod, upload.array('archivos', 2), limitadorPublicaciones, async (req, res) => {
    try {
        const { texto, transcripcion } = req.body;

        // Validaciones básicas de contenido
        if (!texto || texto.trim().length === 0) {
            return res.status(400).json({ mensaje: 'El texto es obligatorio' });
        }
        if (texto.length > 2000) {
            return res.status(400).json({ mensaje: 'El texto no puede superar los 2000 caracteres' });
        }

        // --- PROCESAMIENTO DE ARCHIVOS ---
        const archivos = [];
        if (req.files && req.files.length > 0) {
            const tiposMime = {
                'image/jpeg': 'imagen', 'image/png': 'imagen', 'image/gif': 'imagen', 'image/webp': 'imagen',
                'video/mp4': 'video', 'video/webm': 'video',
                'audio/mpeg': 'audio', 'audio/mp3': 'audio', 'audio/wav': 'audio', 'audio/ogg': 'audio',
            };

            /**
             * Lógica de restricciones multimedia:
             * - Máximo 2 imágenes.
             * - Ó 1 Vídeo exclusivo.
             * - Ó 1 Audio exclusivo.
             * No se permite mezclar tipos.
             */
            const tipos = req.files.map(f => tiposMime[f.mimetype]);
            const tieneImagenes = tipos.filter(t => t === 'imagen').length;
            const tieneVideo = tipos.filter(t => t === 'video').length;
            const tieneAudio = tipos.filter(t => t === 'audio').length;

            if ((tieneVideo > 0 || tieneAudio > 0) && tieneImagenes > 0) {
                return res.status(400).json({ mensaje: 'No se pueden subir imágenes junto con vídeo o audio' });
            }
            if (tieneVideo > 1) return res.status(400).json({ mensaje: 'Solo se puede subir 1 vídeo' });
            if (tieneAudio > 1) return res.status(400).json({ mensaje: 'Solo se puede subir 1 audio' });
            if (tieneImagenes > 2) return res.status(400).json({ mensaje: 'Solo se pueden subir hasta 2 imágenes' });

            for (const file of req.files) {
                archivos.push({
                    url: `/publicaciones/${file.filename}`,
                    tipo: tiposMime[file.mimetype],
                    nombre: file.originalname,
                });
            }
        }

        const publicacion = new Publicacion({
            autor: req.usuario._id,
            texto: texto.trim(),
            archivos,
            transcripcion: transcripcion || '',
        });

        await publicacion.save();

        const publicacionPopulada = await Publicacion.findById(publicacion._id)
            .populate('autor', 'nombre avatar rols');

        res.status(201).json(publicacionPopulada);

        /**
         * TRANSCRIPCIÓN AUTOMÁTICA (Background):
         * Si se sube audio/vídeo y no hay transcripción manual, se dispara el proceso Whisper.
         */
        if (!transcripcion && req.files && req.files.length > 0) {
            const primerMedia = archivos.find(a => a.tipo === 'video' || a.tipo === 'audio');
            if (primerMedia) {
                const archivoNombre = path.basename(primerMedia.url);
                const archivoRutaAbsoluta = path.join(process.cwd(), '..', 'frontend', 'public', 'publicaciones', archivoNombre);

                procesarTranscripcionSegundoPlano(publicacion._id, archivoRutaAbsoluta, req.usuario.idioma || 'spanish')
                    .catch(e => console.error('Error al disparar tarea de transcripción:', e));
            }
        }
    } catch (error) {
        console.error('Error al crear publicación:', error);
        res.status(500).json({ mensaje: 'Error al crear la publicación', error: error.message });
    }
});

/**
 * @route GET /api/publicaciones/feed
 * @desc Algoritmo de feed que prioriza seguidos e intereses, excluyendo bloqueos.
 * @access Público (Con personalización si es privado)
 */
router.get('/feed', authOpcional, async (req, res) => {
    try {
        const pagina = parseInt(req.query.pagina) || 1;
        const limite = parseInt(req.query.limite) || 10;
        const skip = (pagina - 1) * limite;

        let publicaciones = [];
        let total = 0;

        if (req.usuario) {
            /**
             * LÓGICA PARA USUARIOS REGISTRADOS:
             * 1. Identificar seguidos y autores con los que ha interactuado (likes/guardados).
             * 2. Identificar bloqueos (propios, ajenos y de moderación).
             * 3. Buscar publicaciones de este círculo de interés.
             * 4. Rellenar con contenido global si falta para completar la página.
             */
            const seguidos = (req.usuario.seguidos || []).map(id => id.toString());

            const autoresInteractuados = await Publicacion.find({
                $or: [{ likes: req.usuario._id }, { guardados: req.usuario._id }]
            }).distinct('autor');

            const intereses = [...new Set([
                req.usuario._id.toString(),
                ...seguidos,
                ...autoresInteractuados.map(id => id.toString())
            ])];

            const yoBloqueados = (req.usuario.bloqueados || []).map(id => id.toString());
            const meHanBloqueadoDocs = await Usuario.find({ bloqueados: req.usuario._id }).select('_id').lean();
            const meHanBloqueado = meHanBloqueadoDocs.map(u => u._id.toString());

            let excluirAutores = [...new Set([...yoBloqueados, ...meHanBloqueado])];

            const esStaff = req.usuario.rols && (
                req.usuario.rols.includes('mod') ||
                req.usuario.rols.includes('admin') ||
                req.usuario.rols.includes('creador')
            );

            if (!esStaff) {
                const bloqueadosMod = await Usuario.find({ bloqueadoMod: true }).select('_id').lean();
                const idsBloqueadosMod = bloqueadosMod.map(u => u._id.toString());
                excluirAutores = [...new Set([...excluirAutores, ...idsBloqueadosMod])];
            }

            const filtroInteres = excluirAutores.length > 0
                ? { $and: [{ autor: { $in: intereses } }, { autor: { $nin: excluirAutores } }] }
                : { autor: { $in: intereses } };

            const pubSeguidos = await Publicacion.find(filtroInteres)
                .populate('autor', 'nombre avatar rols')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limite);

            if (pubSeguidos.length < limite) {
                const idsExcluir = pubSeguidos.map(p => p._id);
                const restante = limite - pubSeguidos.length;
                const excluirGlobales = [...intereses, ...excluirAutores];

                const pubGlobales = await Publicacion.find({
                    _id: { $nin: idsExcluir },
                    ...(excluirGlobales.length > 0 ? { autor: { $nin: excluirGlobales } } : {}),
                })
                    .populate('autor', 'nombre avatar rols')
                    .sort({ createdAt: -1 })
                    .limit(restante);

                publicaciones = [...pubSeguidos, ...pubGlobales];
            } else {
                publicaciones = pubSeguidos;
            }

            total = excluirAutores.length > 0
                ? await Publicacion.countDocuments({ autor: { $nin: excluirAutores } })
                : await Publicacion.countDocuments();
        } else {
            /** 
             * LÓGICA PARA INVITADOS: 
             * Muestra todo el contenido reciente, ocultando solo lo bloqueado por moderación.
             */
            const bloqueadosMod = await Usuario.find({ bloqueadoMod: true }).select('_id').lean();
            const idsBloqueadosMod = bloqueadosMod.map(u => u._id.toString());

            publicaciones = await Publicacion.find({
                ...(idsBloqueadosMod.length > 0 ? { autor: { $nin: idsBloqueadosMod } } : {})
            })
                .populate('autor', 'nombre avatar rols')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limite);

            total = await Publicacion.countDocuments({
                ...(idsBloqueadosMod.length > 0 ? { autor: { $nin: idsBloqueadosMod } } : {})
            });
        }

        // Enriquecer cada post con metadata social (conteo y previsualización de comentarios)
        const pubsConComentarios = await Promise.all(
            publicaciones.map(async (pub) => {
                const numComentarios = await Comentario.countDocuments({ publicacion: pub._id });
                const ultimos2Comentarios = await Comentario.find({ publicacion: pub._id })
                    .populate('autor', 'nombre avatar rols')
                    .sort({ createdAt: -1 })
                    .limit(2);

                return {
                    ...pub.toObject(),
                    numComentarios,
                    comentariosPreview: ultimos2Comentarios.reverse(),
                };
            })
        );

        res.json({
            publicaciones: pubsConComentarios,
            paginaActual: pagina,
            totalPaginas: Math.ceil(total / limite),
            total,
        });
    } catch (error) {
        console.error('Error al obtener feed:', error);
        res.status(500).json({ mensaje: 'Error al obtener el feed', error: error.message });
    }
});

/**
 * @route GET /api/publicaciones/:id
 * @desc Obtiene una publicación específica por su ID.
 * @access Público (Restringido por moderación)
 */
router.get('/:id', authOpcional, async (req, res) => {
    try {
        const publicacion = await Publicacion.findById(req.params.id)
            .populate('autor', 'nombre avatar rols');

        if (!publicacion) {
            return res.status(404).json({ mensaje: 'Publicación no encontrada' });
        }

        // Verificar si el autor está sancionado (bloqueadoMod)
        const autorPublicacion = await Usuario.findById(publicacion.autor?._id || publicacion.autor).select('bloqueadoMod').lean();
        if (autorPublicacion?.bloqueadoMod) {
            const esStaff = req.usuario?.rols && (
                req.usuario.rols.includes('mod') ||
                req.usuario.rols.includes('admin') ||
                req.usuario.rols.includes('creador')
            );
            const esAutor = req.usuario && req.usuario._id.toString() === (publicacion.autor?._id || publicacion.autor).toString();

            // Solo staff o el propio autor pueden ver contenido baneado
            if (!esStaff && !esAutor) {
                return res.status(403).json({ mensaje: 'Esta publicación no está disponible por motivos de moderación', bloqueadoMod: true });
            }
        }

        const numComentarios = await Comentario.countDocuments({ publicacion: publicacion._id });
        const comentariosPreview = await Comentario.find({ publicacion: publicacion._id })
            .populate('autor', 'nombre avatar')
            .sort({ createdAt: -1 })
            .limit(2);

        const pubObj = publicacion.toObject();
        pubObj.numComentarios = numComentarios;
        pubObj.comentariosPreview = comentariosPreview.reverse();

        res.json(pubObj);
    } catch (error) {
        if (error.name === 'CastError') return res.status(404).json({ mensaje: 'Publicación no encontrada' });
        res.status(500).json({ mensaje: 'Error al obtener la publicación', error: error.message });
    }
});

/**
 * @route DELETE /api/publicaciones/:id
 * @desc Elimina una publicación y limpia todos sus archivos y rastro social.
 * @access Privado (Solo Autor)
 */
router.delete('/:id', proteger, restringirBloqueadoMod, async (req, res) => {
    try {
        const publicacion = await Publicacion.findById(req.params.id);

        if (!publicacion) return res.status(404).json({ mensaje: 'Publicación no encontrada' });

        // Seguridad: Verificar que el que borra es el dueño
        if (publicacion.autor.toString() !== req.usuario._id.toString()) {
            return res.status(403).json({ mensaje: 'No tienes permiso para eliminar esta publicación' });
        }

        // LIMPIEZA DE ARQUITECTURA:
        // 1. Borrar archivos físicos del servidor para no ocupar espacio innecesario
        if (publicacion.archivos && publicacion.archivos.length > 0) {
            publicacion.archivos.forEach(archivo => borrarArchivo(archivo.url));
        }

        // 2. Limpieza de base de datos relacionada
        await Comentario.deleteMany({ publicacion: publicacion._id });
        await Notificacion.deleteMany({ referencia: publicacion._id });
        await publicacion.deleteOne();

        res.json({ mensaje: 'Publicación eliminada correctamente' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar la publicación', error: error.message });
    }
});

/**
 * @route PUT /api/publicaciones/:id/texto
 * @desc Edita el cuerpo de texto de una publicación existente.
 * @access Privado (Solo Autor)
 */
router.put('/:id/texto', proteger, restringirBloqueadoMod, async (req, res) => {
    try {
        const { texto } = req.body;
        if (!texto || texto.trim().length === 0) return res.status(400).json({ mensaje: 'El texto es obligatorio' });
        if (texto.length > 2000) return res.status(400).json({ mensaje: 'El texto no puede superar los 2000 caracteres' });

        const publicacion = await Publicacion.findById(req.params.id);
        if (!publicacion) return res.status(404).json({ mensaje: 'Publicación no encontrada' });

        if (publicacion.autor.toString() !== req.usuario._id.toString()) {
            return res.status(403).json({ mensaje: 'No tienes permiso para editar esta publicación' });
        }

        publicacion.texto = texto.trim();
        await publicacion.save();

        res.json(publicacion);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al editar el texto', error: error.message });
    }
});

/**
 * @route PUT /api/publicaciones/:id/like
 * @desc Alterna (añade/quita) un "me gusta" en la publicación y notifica al autor.
 * @access Privado (JWT, Sin Bloqueo Mod)
 */
router.put('/:id/like', proteger, restringirBloqueadoMod, limitadorAcciones, async (req, res) => {
    try {
        const publicacion = await Publicacion.findById(req.params.id);
        if (!publicacion) return res.status(404).json({ mensaje: 'Publicación no encontrada' });

        const yaLeDioLike = publicacion.likes.includes(req.usuario._id);

        if (yaLeDioLike) {
            publicacion.likes.pull(req.usuario._id);
        } else {
            publicacion.likes.push(req.usuario._id);

            // Generar notificación si no es un autolike
            if (publicacion.autor.toString() !== req.usuario._id.toString()) {
                await Notificacion.create({
                    tipo: 'like',
                    emisor: req.usuario._id,
                    receptor: publicacion.autor,
                    referencia: publicacion._id,
                });
            }
        }

        await publicacion.save();
        res.json({ likes: publicacion.likes, liked: !yaLeDioLike });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al dar like', error: error.message });
    }
});

/**
 * @route POST /api/publicaciones/:id/compartir
 * @desc Envía una publicación por mensaje directo a múltiples destinatarios.
 * @access Privado (JWT, Sin Bloqueo Mod)
 */
router.post('/:id/compartir', proteger, restringirBloqueadoMod, limitadorAcciones, async (req, res) => {
    try {
        const { destinatarios } = req.body; // IDs de los usuarios destino

        if (!destinatarios || destinatarios.length === 0) {
            return res.status(400).json({ mensaje: 'Debes seleccionar al menos un destinatario' });
        }

        const publicacion = await Publicacion.findById(req.params.id);
        if (!publicacion) return res.status(404).json({ mensaje: 'Publicación no encontrada' });

        const io = getIO();

        for (const destinatarioId of destinatarios) {
            // 1. Asegurar la existencia de una conversación privada entre emisor y receptor
            let conversacion = await Conversacion.findOne({
                esGrupo: false,
                participantes: { $all: [req.usuario._id, destinatarioId], $size: 2 },
            });

            if (!conversacion) {
                conversacion = await Conversacion.create({
                    participantes: [req.usuario._id, destinatarioId],
                    esGrupo: false,
                    creador: req.usuario._id,
                    ultimaActividad: new Date(),
                });
            }

            // 2. Inyectar la publicación compartida como un mensaje especial de chat
            const mensaje = await Mensaje.create({
                conversacion: conversacion._id,
                remitente: req.usuario._id,
                texto: '', // El mensaje es puramente la referencia a la publicación
                publicacionCompartida: publicacion._id,
                leidoPor: [req.usuario._id],
            });

            conversacion.ultimaActividad = new Date();
            await conversacion.save();

            // 3. Emitir evento Socket.IO para actualización en tiempo real del chat
            if (io) {
                const mensajePopulado = await Mensaje.findById(mensaje._id)
                    .populate('remitente', 'nombre avatar')
                    .populate({
                        path: 'publicacionCompartida',
                        select: 'texto archivos autor',
                        populate: { path: 'autor', select: 'nombre' },
                    });
                io.to(conversacion._id.toString()).emit('nuevoMensaje', mensajePopulado);
            }

            // 4. Crear también una notificación push interna
            await Notificacion.create({
                tipo: 'compartir',
                emisor: req.usuario._id,
                receptor: destinatarioId,
                referencia: publicacion._id,
            });
        }

        res.json({ mensaje: 'Publicación compartida correctamente' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al compartir', error: error.message });
    }
});

export default router;
