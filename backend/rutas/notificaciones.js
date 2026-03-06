import express from 'express';
import Notificacion from '../bd/modelos/Notificacion.js';
import proteger from '../middleware/auth.js';

const router = express.Router();

/**
 * @route GET /api/notificaciones
 * @desc Obtiene la lista de notificaciones del usuario autenticado con paginación.
 * @access Privado (JWT)
 */
router.get('/', proteger, async (req, res) => {
    try {
        const pagina = parseInt(req.query.pagina) || 1;
        const limite = parseInt(req.query.limite) || 20;
        const skip = (pagina - 1) * limite;

        // Buscar notificaciones donde el receptor sea el usuario logueado
        const notificaciones = await Notificacion.find({ receptor: req.usuario._id })
            .populate('emisor', 'nombre avatar') // Obtener datos básicos del emisor
            .sort({ createdAt: -1 })             // De más recientes a más antiguas
            .skip(skip)
            .limit(limite);

        const total = await Notificacion.countDocuments({ receptor: req.usuario._id });

        res.json({
            notificaciones,
            paginaActual: pagina,
            totalPaginas: Math.ceil(total / limite),
            total,
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener las notificaciones', error: error.message });
    }
});

/**
 * @route GET /api/notificaciones/no-leidas
 * @desc Devuelve el número de notificaciones que el usuario aún no ha visto.
 * @access Privado (JWT)
 */
router.get('/no-leidas', proteger, async (req, res) => {
    try {
        const count = await Notificacion.countDocuments({
            receptor: req.usuario._id,
            leida: false,
        });

        res.json({ count });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al contar notificaciones', error: error.message });
    }
});

/**
 * @route PUT /api/notificaciones/leer-todas
 * @desc Marca todas las notificaciones pendientes del usuario como leídas.
 * @access Privado (JWT)
 */
router.put('/leer-todas', proteger, async (req, res) => {
    try {
        await Notificacion.updateMany(
            { receptor: req.usuario._id, leida: false },
            { leida: true }
        );

        res.json({ mensaje: 'Todas las notificaciones marcadas como leídas' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al marcar notificaciones', error: error.message });
    }
});

/**
 * @route PUT /api/notificaciones/:id/leer
 * @desc Marca una notificación específica como leída.
 * @access Privado (JWT)
 */
router.put('/:id/leer', proteger, async (req, res) => {
    try {
        const notificacion = await Notificacion.findOneAndUpdate(
            { _id: req.params.id, receptor: req.usuario._id },
            { leida: true },
            { new: true }
        );

        if (!notificacion) {
            return res.status(404).json({ mensaje: 'Notificación no encontrada' });
        }

        res.json(notificacion);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al marcar notificación', error: error.message });
    }
});

export default router;
