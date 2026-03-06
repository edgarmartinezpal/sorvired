import express from 'express';
import Usuario from '../bd/modelos/Usuario.js';
import Publicacion from '../bd/modelos/Publicacion.js';
import Comentario from '../bd/modelos/Comentario.js';
import Notificacion from '../bd/modelos/Notificacion.js';
import Conversacion from '../bd/modelos/Conversacion.js';
import Mensaje from '../bd/modelos/Mensaje.js';
import proteger from '../middleware/auth.js';
import { esAdmin, esCreador, verificarJerarquia } from '../middleware/rolMiddleware.js';
import { deepCleanupUser } from '../utils/userCleanupUtils.js';

const router = express.Router();

/**
 * SEGURIDAD DE RUTA:
 * Todos los endpoints de este archivo requieren estar logueado y poseer el rol 'admin'.
 */
router.use(proteger, esAdmin);

/**
 * @route DELETE /api/admin/usuarios/:id
 * @desc Elimina una cuenta de forma definitiva (Cleanup profundo).
 * Solo permitido si el objetivo no es admin/creador (Jerarquía).
 */
router.delete('/usuarios/:id', async (req, res) => {
    try {
        const usuario = await Usuario.findById(req.params.id);
        if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

        // Impedir que un admin borre a otro admin o al creador
        if (verificarJerarquia(req, res, usuario.rols)) return;

        await deepCleanupUser(usuario._id);
        res.json({ mensaje: 'Cuenta eliminada definitivamente' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar la cuenta', error: error.message });
    }
});

/**
 * @route GET /api/admin/usuarios/:id/conversaciones
 * @desc Inspección administrativa: Permite ver la lista de chats de cualquier usuario.
 */
router.get('/usuarios/:id/conversaciones', async (req, res) => {
    try {
        const usuarioObj = await Usuario.findById(req.params.id).select('nombre avatar');
        if (!usuarioObj) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

        const conversaciones = await Conversacion.find({ participantes: req.params.id })
            .populate('participantes', 'nombre avatar')
            .populate({
                path: 'ultimoMensaje',
                populate: { path: 'remitente', select: 'nombre' },
            })
            .sort({ ultimaActividad: -1 });

        res.json(conversaciones);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener las conversaciones', error: error.message });
    }
});

/**
 * @route GET /api/admin/usuarios
 * @desc Listado maestro de usuarios con filtros avanzados para el panel de administración.
 */
router.get('/usuarios', async (req, res) => {
    try {
        const { rol, bloqueadoMod, q, sort = 'createdAt', order = 'desc', pagina = 1, limite = 25 } = req.query;

        const filtro = {};
        if (rol) filtro.rols = rol;
        if (bloqueadoMod !== undefined) filtro.bloqueadoMod = bloqueadoMod === 'true';
        if (q) {
            filtro.$or = [
                { nombre: { $regex: q, $options: 'i' } },
                { correo: { $regex: q, $options: 'i' } }
            ];
        }

        const skip = (parseInt(pagina) - 1) * parseInt(limite);
        const sortObj = { [sort]: order === 'desc' ? -1 : 1 };

        const [usuarios, total] = await Promise.all([
            Usuario.find(filtro)
                .select('nombre avatar rols createdAt bloqueadoMod correo')
                .sort(sortObj)
                .skip(skip)
                .limit(parseInt(limite)),
            Usuario.countDocuments(filtro)
        ]);

        res.json({
            usuarios,
            total,
            paginaActual: parseInt(pagina),
            totalPaginas: Math.ceil(total / parseInt(limite))
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener listado de usuarios', error: error.message });
    }
});

/**
 * @route GET /api/admin/estadisticas
 * @desc Genera un reporte detallado de salud y actividad de la plataforma (Dashboard).
 */
router.get('/estadisticas', async (req, res) => {
    try {
        const [
            totalUsuarios,
            usuariosHoy,
            usuariosEstaSemana,
            totalPublicaciones,
            publicacionesHoy,
            totalComentarios,
            totalConversaciones,
            totalMensajes,
            usuariosBloqueadosMod,
            usuariosAdmin,
            usuariosMod,
            reporteMediane,
        ] = await Promise.all([
            Usuario.countDocuments(),
            Usuario.countDocuments({ createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
            Usuario.countDocuments({ createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }),
            Publicacion.countDocuments(),
            Publicacion.countDocuments({ createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
            Comentario.countDocuments(),
            Conversacion.countDocuments(),
            Mensaje.countDocuments(),
            Usuario.countDocuments({ bloqueadoMod: true }),
            Usuario.countDocuments({ rols: 'admin' }),
            Usuario.countDocuments({ rols: 'mod' }),
            // Agregación para obtener métricas acumuladas de interacción
            Publicacion.aggregate([
                {
                    $group: {
                        _id: null,
                        totalLikes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
                        totalGuardados: { $sum: { $size: { $ifNull: ['$guardados', []] } } },
                    }
                }
            ]),
        ]);

        const totalesMediane = reporteMediane[0] || { totalLikes: 0, totalGuardados: 0 };

        const usuariosRecientes = await Usuario.find()
            .select('nombre avatar rols createdAt bloqueadoMod')
            .sort({ createdAt: -1 })
            .limit(10);

        res.json({
            usuarios: {
                total: totalUsuarios,
                hoy: usuariosHoy,
                ultimaSemana: usuariosEstaSemana,
                bloqueadosMod: usuariosBloqueadosMod,
                administradores: usuariosAdmin,
                moderadores: usuariosMod,
            },
            publicaciones: {
                total: totalPublicaciones,
                hoy: publicacionesHoy,
            },
            interacciones: {
                totalLikes: totalesMediane.totalLikes,
                totalGuardados: totalesMediane.totalGuardados,
                totalComentarios,
            },
            mensajeria: {
                totalConversaciones,
                totalMensajes,
            },
            usuariosRecientes,
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener las estadísticas', error: error.message });
    }
});

/**
 * @route PUT /api/admin/usuarios/:id/rol
 * @desc Asigna o retira el rol de MODERADOR a un usuario.
 */
router.put('/usuarios/:id/rol', async (req, res) => {
    try {
        const { rol, accion } = req.body; // accion: 'agregar' | 'quitar'

        if (rol !== 'mod') return res.status(400).json({ mensaje: 'Solo puedes asignar/quitar el rol mod desde aquí' });

        const objetivo = await Usuario.findById(req.params.id);
        if (!objetivo) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

        // No permitir que un admin modifique a otro admin/creador
        if (verificarJerarquia(req, res, objetivo.rols)) return;

        let nuevosRols;
        if (accion === 'agregar') {
            nuevosRols = [...new Set([...objetivo.rols, 'mod'])];
        } else {
            nuevosRols = objetivo.rols.filter(r => r !== 'mod');
            if (!nuevosRols.includes('usuario')) nuevosRols.push('usuario');
        }

        objetivo.rols = nuevosRols;
        await objetivo.save();

        res.json({ mensaje: `Rol mod ${accion === 'agregar' ? 'asignado' : 'eliminar'} correctamente`, usuario: objetivo });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al modificar el rol', error: error.message });
    }
});

/**
 * @route PUT /api/admin/usuarios/:id/rol-admin
 * @desc Asigna el rol de ADMINISTRADOR (Poder absoluto). 
 * Solo ejecutable por el ROL CREADOR.
 */
router.put('/usuarios/:id/rol-admin', proteger, esCreador, async (req, res) => {
    try {
        const { accion } = req.body;

        const objetivo = await Usuario.findById(req.params.id);
        if (!objetivo) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

        // Protección especial: el rol Creador es inamovible
        if (objetivo.rols.includes('creador')) {
            return res.status(403).json({ mensaje: 'No puedes modificar el rol del creador' });
        }

        let nuevosRols;
        if (accion === 'agregar') {
            nuevosRols = [...new Set([...objetivo.rols, 'admin'])];
        } else {
            nuevosRols = objetivo.rols.filter(r => r !== 'admin');
            if (!nuevosRols.includes('usuario')) nuevosRols.push('usuario');
        }

        objetivo.rols = nuevosRols;
        await objetivo.save();

        res.json({ mensaje: `Rol admin ${accion === 'agregar' ? 'asignado' : 'eliminar'} correctamente`, usuario: objetivo });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al modificar el rol de admin', error: error.message });
    }
});

export default router;
