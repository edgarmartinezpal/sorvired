import express from 'express';
import Usuario from '../bd/modelos/Usuario.js';
import Notificacion from '../bd/modelos/Notificacion.js';
import proteger from '../middleware/auth.js';
import { limitadorAcciones } from '../middleware/rateLimiter.js';
import { restringirBloqueadoMod } from '../middleware/modMiddleware.js';

const router = express.Router();

/**
 * @route POST /api/seguimiento/:userId/seguir
 * @desc Permite al usuario autenticado seguir a otro usuario.
 * @access Privado (JWT, Sin Bloqueo Mod, Con Limite de Acciones)
 */
router.post('/:userId/seguir', proteger, restringirBloqueadoMod, limitadorAcciones, async (req, res) => {
    try {
        const usuarioASeguir = await Usuario.findById(req.params.userId);

        // Validar existencia del usuario objetivo
        if (!usuarioASeguir) {
            return res.status(404).json({ mensaje: 'Usuario no encontrado' });
        }

        // Impedir que un usuario se siga a sí mismo
        if (req.params.userId === req.usuario._id.toString()) {
            return res.status(400).json({ mensaje: 'No puedes seguirte a ti mismo' });
        }

        // Verificar si la relación de seguimiento ya existe en el array del usuario
        if (req.usuario.seguidos.includes(req.params.userId)) {
            return res.status(400).json({ mensaje: 'Ya sigues a este usuario' });
        }

        // --- ACTUALIZACIÓN ATÓMICA DE LA RELACIÓN ---

        // Añadir el ID del objetivo a la lista de 'seguidos' del actor
        await Usuario.findByIdAndUpdate(req.usuario._id, {
            $push: { seguidos: req.params.userId },
        });

        // Añadir el ID del actor a la lista de 'seguidores' del objetivo
        await Usuario.findByIdAndUpdate(req.params.userId, {
            $push: { seguidores: req.usuario._id },
        });

        // Generar una notificación para informar al usuario objetivo del nuevo seguidor
        await Notificacion.create({
            tipo: 'seguimiento',
            emisor: req.usuario._id,
            receptor: req.params.userId,
        });

        res.json({ mensaje: 'Ahora sigues a este usuario' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al seguir al usuario', error: error.message });
    }
});

/**
 * @route DELETE /api/seguimiento/:userId/seguir
 * @desc Permite al usuario autenticado dejar de seguir a otro usuario.
 * @access Privado (JWT, Sin Bloqueo Mod)
 */
router.delete('/:userId/seguir', proteger, restringirBloqueadoMod, async (req, res) => {
    try {
        // Validar que realmente existe la relación antes de intentar borrarla
        if (!req.usuario.seguidos.includes(req.params.userId)) {
            return res.status(400).json({ mensaje: 'No sigues a este usuario' });
        }

        // Eliminar referencias mutuas en ambos perfiles de usuario
        await Usuario.findByIdAndUpdate(req.usuario._id, {
            $pull: { seguidos: req.params.userId },
        });

        await Usuario.findByIdAndUpdate(req.params.userId, {
            $pull: { seguidores: req.usuario._id },
        });

        res.json({ mensaje: 'Has dejado de seguir a este usuario' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al dejar de seguir', error: error.message });
    }
});

/**
 * @route GET /api/seguimiento/mutuos
 * @desc Lista los usuarios que se siguen mutuamente con el usuario autenticado.
 * Útil para funciones de compartición privada o creación de grupos.
 * @access Privado (JWT)
 */
router.get('/mutuos', proteger, async (req, res) => {
    try {
        // Obtener el perfil completo del usuario con los datos de sus seguidores y seguidos poblados
        const usuario = await Usuario.findById(req.usuario._id)
            .populate('seguidos', 'nombre avatar')
            .populate('seguidores', 'nombre avatar');

        // Filtrar la intersección: usuarios presentes en ambas listas
        const seguidoresIds = usuario.seguidores.map(s => s._id.toString());
        const mutuos = usuario.seguidos.filter(s => seguidoresIds.includes(s._id.toString()));

        res.json(mutuos);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener seguidores mutuos', error: error.message });
    }
});

export default router;
