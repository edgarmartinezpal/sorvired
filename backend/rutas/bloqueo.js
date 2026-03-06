import express from 'express';
import proteger from '../middleware/auth.js';
import Usuario from '../bd/modelos/Usuario.js';
import { limitadorAcciones } from '../middleware/rateLimiter.js';
import { restringirBloqueadoMod } from '../middleware/modMiddleware.js';

const router = express.Router();

/**
 * @route POST /api/bloqueo/:id
 * @desc Bloquea a un usuario. Esto corta toda comunicación y seguimiento mutuo.
 * @access Privado (JWT, Sin Bloqueo Mod)
 */
router.post('/:id', proteger, restringirBloqueadoMod, limitadorAcciones, async (req, res) => {
    try {
        const objetivo = await Usuario.findById(req.params.id);
        if (!objetivo) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

        // Impedir el autobloqueo
        if (req.params.id === req.usuario._id.toString()) {
            return res.status(400).json({ mensaje: 'No puedes bloquearte a ti mismo' });
        }

        const yo = await Usuario.findById(req.usuario._id);

        // Validar si el usuario ya forma parte de la lista de bloqueados
        if (yo.bloqueados.includes(req.params.id)) {
            return res.status(400).json({ mensaje: 'Ya has bloqueado a este usuario' });
        }

        /**
         * ACCIÓN DE BLOQUEO:
         * 1. Añade el ID al array de 'bloqueados'.
         * 2. Elimina cualquier relación de seguimiento previa (limpieza social).
         */
        yo.bloqueados.push(req.params.id);
        yo.seguidos = yo.seguidos.filter(id => id.toString() !== req.params.id);
        yo.seguidores = yo.seguidores.filter(id => id.toString() !== req.params.id);
        await yo.save();

        // Limpiar también el perfil del usuario bloqueado (quitarle al bloqueador de sus listas)
        objetivo.seguidos = objetivo.seguidos.filter(id => id.toString() !== req.usuario._id.toString());
        objetivo.seguidores = objetivo.seguidores.filter(id => id.toString() !== req.usuario._id.toString());
        await objetivo.save();

        res.json({ bloqueado: true });
    } catch (error) {
        console.error('Error al bloquear:', error);
        res.status(500).json({ mensaje: 'Error al bloquear usuario', error: error.message });
    }
});

/**
 * @route DELETE /api/bloqueo/:id
 * @desc Desbloquea a un usuario, permitiendo volver a interactuar.
 * @access Privado (JWT, Sin Bloqueo Mod)
 */
router.delete('/:id', proteger, restringirBloqueadoMod, async (req, res) => {
    try {
        const yo = await Usuario.findById(req.usuario._id);

        // Eliminar el ID de la lista de bloqueados
        yo.bloqueados = yo.bloqueados.filter(id => id.toString() !== req.params.id);
        await yo.save();

        res.json({ bloqueado: false });
    } catch (error) {
        console.error('Error al desbloquear:', error);
        res.status(500).json({ mensaje: 'Error al desbloquear usuario', error: error.message });
    }
});

/**
 * @route GET /api/bloqueo
 * @desc Obtiene la lista de usuarios bloqueados por el usuario autenticado.
 * @access Privado (JWT)
 */
router.get('/', proteger, async (req, res) => {
    try {
        const yo = await Usuario.findById(req.usuario._id).populate('bloqueados', 'nombre avatar');
        res.json(yo.bloqueados || []);
    } catch (error) {
        console.error('Error al obtener bloqueados:', error);
        res.status(500).json({ mensaje: 'Error al obtener lista de bloqueados', error: error.message });
    }
});

/**
 * @route GET /api/bloqueo/:id/estado
 * @desc Comprueba rápidamente si un usuario específico está bloqueado.
 * @access Privado (JWT)
 */
router.get('/:id/estado', proteger, async (req, res) => {
    try {
        const yo = await Usuario.findById(req.usuario._id);
        const bloqueado = yo.bloqueados.some(id => id.toString() === req.params.id);
        res.json({ bloqueado });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al comprobar bloqueo', error: error.message });
    }
});

export default router;
