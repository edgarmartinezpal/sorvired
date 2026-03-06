import express from 'express';
import Comentario from '../bd/modelos/Comentario.js';
import Publicacion from '../bd/modelos/Publicacion.js';
import Notificacion from '../bd/modelos/Notificacion.js';
import proteger from '../middleware/auth.js';
import { limitadorComentarios } from '../middleware/rateLimiter.js';
import { restringirBloqueadoMod } from '../middleware/modMiddleware.js';
import { uploadComentario } from '../middleware/upload.js';
import { borrarArchivo } from '../utils/archivoUtils.js';

const router = express.Router();

/**
 * @route POST /api/comentarios/:publicacionId
 * @desc Crea un nuevo comentario o respuesta en una publicación, permitiendo adjuntar archivos.
 * @access Privado (JWT, Sin Bloqueo Mod, Con Límite)
 */
router.post('/:publicacionId', proteger, restringirBloqueadoMod, uploadComentario.array('archivos', 4), limitadorComentarios, async (req, res) => {
    try {
        const { texto, padre } = req.body;

        // Validar que el comentario no esté vacío (debe tener texto o archivos)
        if (!texto && (!req.files || req.files.length === 0)) {
            return res.status(400).json({ mensaje: 'El comentario debe tener texto o archivos multimedia' });
        }

        if (texto && texto.length > 500) {
            return res.status(400).json({ mensaje: 'El comentario no puede superar los 500 caracteres' });
        }

        const publicacion = await Publicacion.findById(req.params.publicacionId);
        if (!publicacion) {
            return res.status(404).json({ mensaje: 'Publicación no encontrada' });
        }

        // --- PROCESAMIENTO DE ARCHIVOS ---
        const archivos = [];
        if (req.files && req.files.length > 0) {
            req.files.forEach(file => {
                let tipo = 'imagen';
                if (file.mimetype.startsWith('video/')) tipo = 'video';
                if (file.mimetype.startsWith('audio/')) tipo = 'audio';
                archivos.push({
                    url: `/comentarios/${file.filename}`,
                    tipo,
                    nombre: file.originalname
                });
            });
        }

        const comentario = new Comentario({
            autor: req.usuario._id,
            publicacion: req.params.publicacionId,
            texto: (texto || '').trim(),
            archivos,
            padre: padre || null, // Referencia a otro comentario si es una respuesta anidada
        });

        await comentario.save();

        // Notificar al autor de la publicación (si el comentario es de otra persona)
        if (publicacion.autor.toString() !== req.usuario._id.toString()) {
            await Notificacion.create({
                tipo: 'comentario',
                emisor: req.usuario._id,
                receptor: publicacion.autor,
                referencia: publicacion._id,
            });
        }

        // Devolver el comentario con los datos del autor y el padre (si existe) cargados
        const comentarioPopulado = await Comentario.findById(comentario._id)
            .populate('autor', 'nombre avatar rols')
            .populate({
                path: 'padre',
                select: 'texto autor',
                populate: { path: 'autor', select: 'nombre' }
            });

        res.status(201).json(comentarioPopulado);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al crear el comentario', error: error.message });
    }
});

/**
 * @route GET /api/comentarios/:publicacionId
 * @desc Lista todos los comentarios de una publicación con paginación.
 * @access Público
 */
router.get('/:publicacionId', async (req, res) => {
    try {
        const pagina = parseInt(req.query.pagina) || 1;
        const limite = parseInt(req.query.limite) || 20;
        const skip = (pagina - 1) * limite;

        const comentarios = await Comentario.find({ publicacion: req.params.publicacionId })
            .populate('autor', 'nombre avatar rols')
            .populate({
                path: 'padre',
                select: 'texto autor',
                populate: { path: 'autor', select: 'nombre' }
            })
            .sort({ createdAt: -1 }) // Mostrar los más recientes primero
            .skip(skip)
            .limit(limite);

        const total = await Comentario.countDocuments({ publicacion: req.params.publicacionId });

        res.json({
            comentarios,
            paginaActual: pagina,
            totalPaginas: Math.ceil(total / limite),
            total,
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener los comentarios', error: error.message });
    }
});

/**
 * @route DELETE /api/comentarios/:comentarioId
 * @desc Elimina un comentario y todas sus respuestas de forma recursiva.
 * @access Privado (Autor del comentario o Autor de la publicación)
 */
router.delete('/:comentarioId', proteger, async (req, res) => {
    try {
        const comentario = await Comentario.findById(req.params.comentarioId);
        if (!comentario) return res.status(404).json({ mensaje: 'Comentario no encontrado' });

        const publicacion = await Publicacion.findById(comentario.publicacion);

        // Autorización: el dueño del comentario o el dueño de la publicación donde está el comentario
        const esAutorComentario = comentario.autor.toString() === req.usuario._id.toString();
        const esAutorPublicacion = publicacion && publicacion.autor.toString() === req.usuario._id.toString();

        if (!esAutorComentario && !esAutorPublicacion) {
            return res.status(403).json({ mensaje: 'No tienes permiso para eliminar este comentario' });
        }

        /**
         * LÓGICA DE BORRADO RECURSIVO:
         * Si borramos un comentario, también deben desaparecer todas sus respuestas 
         * y los archivos asociados para mantener la integridad del sistema.
         */
        const borrarHijosRecursivo = async (parentId) => {
            const hijos = await Comentario.find({ padre: parentId });
            for (const hijo of hijos) {
                // 1. Borrar archivos físicos del hijo
                if (hijo.archivos && hijo.archivos.length > 0) {
                    for (const arc of hijo.archivos) await borrarArchivo(arc.url);
                }
                // 2. Recursión profunda
                await borrarHijosRecursivo(hijo._id);
                // 3. Eliminar documento
                await hijo.deleteOne();
            }
        };

        // Borrar archivos del comentario raíz
        if (comentario.archivos && comentario.archivos.length > 0) {
            for (const arc of comentario.archivos) await borrarArchivo(arc.url);
        }

        // Ejecutar limpieza de descendientes
        await borrarHijosRecursivo(comentario._id);

        await comentario.deleteOne();
        res.json({ mensaje: 'Comentario eliminado', comentarioId: req.params.comentarioId });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar el comentario', error: error.message });
    }
});

export default router;
