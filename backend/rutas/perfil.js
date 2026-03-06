import express from 'express';
import Usuario from '../bd/modelos/Usuario.js';
import Publicacion from '../bd/modelos/Publicacion.js';
import Comentario from '../bd/modelos/Comentario.js';
import proteger from '../middleware/auth.js';
import { uploadAvatar } from '../middleware/upload.js';
import { limitadorAjustes } from '../middleware/rateLimiter.js';
import { restringirBloqueadoMod } from '../middleware/modMiddleware.js';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv'; dotenv.config();
import { borrarArchivo } from '../utils/archivoUtils.js';
import { deepCleanupUser } from '../utils/userCleanupUtils.js';

/**
 * Middleware de autenticación opcional.
 * Permite que los endpoints de perfil identifiquen quién está visitando la página
 * para personalizar la vista (mostrar/ocultar botones de edición o seguimiento)
 * sin prohibir el acceso a usuarios no logueados o invitados.
 */
const authOpcional = async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.usuario = await Usuario.findById(decoded.id).select('-contrasena');
        } catch { /* Token inválido: continuar como invitado */ }
    }
    next();
};

const router = express.Router();

/**
 * @route GET /api/perfil/:id
 * @desc Obtiene la información pública del perfil de un usuario.
 * @access Público (Invitado o Autenticado)
 */
router.get('/:id', authOpcional, async (req, res) => {
    try {
        // Obtener datos del usuario excluyendo información sensible
        const usuario = await Usuario.findById(req.params.id)
            .select('-contrasena -__v -bloqueados');

        if (!usuario) {
            return res.status(404).json({ mensaje: 'Usuario no encontrado' });
        }

        // Evaluar permisos del visitante
        const esStaff = req.usuario?.rols && (
            req.usuario.rols.includes('mod') ||
            req.usuario.rols.includes('admin') ||
            req.usuario.rols.includes('creador')
        );
        const esPropio = req.usuario && req.usuario._id.toString() === usuario._id.toString();

        let totalPublicaciones = 0;
        /**
         * Lógica de visibilidad social:
         * Si un usuario está bloqueado por moderación, solo él mismo o el staff 
         * pueden ver las estadísticas reales y el contenido. 
         * Para el resto del público, aparece como una "cuenta fantasma".
         */
        if (!usuario.bloqueadoMod || esStaff || esPropio) {
            totalPublicaciones = await Publicacion.countDocuments({ autor: usuario._id });
        }

        res.json({
            _id: usuario._id,
            nombre: usuario.nombre,
            correo: usuario.correo,
            avatar: usuario.avatar,
            bio: usuario.bio,
            seguidores: usuario.seguidores || [],
            seguidos: usuario.seguidos || [],
            totalSeguidores: (usuario.seguidores || []).length,
            totalSeguidos: (usuario.seguidos || []).length,
            totalPublicaciones,
            createdAt: usuario.createdAt,
            rols: usuario.rols || ['usuario'],
            bloqueadoMod: usuario.bloqueadoMod || false,
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener el perfil', error: error.message });
    }
});

/**
 * @route GET /api/perfil/:id/publicaciones
 * @desc Obtiene el feed de publicaciones de un perfil específico con paginación.
 * @access Público (Restringido si el perfil está bloqueadoMod)
 */
router.get('/:id/publicaciones', authOpcional, async (req, res) => {
    try {
        const { pagina = 1, limite = 10 } = req.query;
        const skip = (parseInt(pagina) - 1) * parseInt(limite);

        const perfilUsuario = await Usuario.findById(req.params.id).select('bloqueadoMod rols').lean();
        if (!perfilUsuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

        // Verificación de bloqueo por moderación
        if (perfilUsuario.bloqueadoMod) {
            const esStaff = req.usuario?.rols && (
                req.usuario.rols.includes('mod') ||
                req.usuario.rols.includes('admin') ||
                req.usuario.rols.includes('creador')
            );
            const esPropio = req.usuario && req.usuario._id.toString() === req.params.id.toString();

            // Si no es staff ni el dueño, el contenido está oculto
            if (!esStaff && !esPropio) {
                return res.json({ publicaciones: [], paginaActual: 1, totalPaginas: 1, total: 0, bloqueadoMod: true });
            }
        }

        const publicaciones = await Publicacion.find({ autor: req.params.id })
            .populate('autor', 'nombre avatar rols')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limite));

        // Enriquecer publicaciones con contador de comentarios y una pequeña vista previa
        const pubsConComentarios = await Promise.all(
            publicaciones.map(async (pub) => {
                const numComentarios = await Comentario.countDocuments({ publicacion: pub._id });
                const comentariosPreview = await Comentario.find({ publicacion: pub._id })
                    .populate('autor', 'nombre avatar rols')
                    .sort({ createdAt: -1 })
                    .limit(2);
                return {
                    ...pub.toObject(),
                    numComentarios,
                    comentariosPreview: comentariosPreview.reverse(), // Orden cronológico para la vista previa
                };
            })
        );

        const total = await Publicacion.countDocuments({ autor: req.params.id });

        res.json({
            publicaciones: pubsConComentarios,
            paginaActual: parseInt(pagina),
            totalPaginas: Math.ceil(total / parseInt(limite)),
            total,
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener publicaciones', error: error.message });
    }
});

/**
 * @route PUT /api/perfil/editar
 * @desc Actualiza la información del perfil propio, incluyendo avatar y biografía.
 * @access Privado (JWT, Sin Bloqueo Mod)
 */
router.put('/editar', proteger, restringirBloqueadoMod, uploadAvatar.single('avatar'), limitadorAjustes, async (req, res) => {
    try {
        const actualizaciones = {};

        // Validar y asignar campos editables
        if (req.body.nombre) actualizaciones.nombre = req.body.nombre;
        if (req.body.bio !== undefined) actualizaciones.bio = req.body.bio;

        // Manejar subida de nueva imagen de perfil
        if (req.file) {
            const usuarioActual = await Usuario.findById(req.usuario._id);
            // Limpieza: borrar el avatar anterior del sistema de archivos si no es una URL externa
            if (usuarioActual && usuarioActual.avatar && !usuarioActual.avatar.startsWith('http')) {
                borrarArchivo(usuarioActual.avatar);
            }
            actualizaciones.avatar = `/fotos_de_perfil/${req.file.filename}`;
        }

        const usuario = await Usuario.findByIdAndUpdate(
            req.usuario._id,
            actualizaciones,
            { new: true }
        ).select('-contrasena -__v');

        res.json(usuario);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al actualizar el perfil', error: error.message });
    }
});

/**
 * @route PUT /api/perfil/cambiar-contrasena
 * @desc Permite modificar la contraseña validando primero la contraseña actual.
 * @access Privado (JWT, Sin Bloqueo Mod)
 */
router.put('/cambiar-contrasena', proteger, restringirBloqueadoMod, async (req, res) => {
    try {
        const { contrasenaActual, contrasenaNueva } = req.body;

        if (!contrasenaActual || !contrasenaNueva) {
            return res.status(400).json({ mensaje: 'Debes rellenar ambos campos de contraseña' });
        }

        /**
         * Validación de política de seguridad para nuevas contraseñas:
         * Mínimo 8 caracteres, 1 mayúscula, 1 número y 1 símbolo.
         */
        const regexContrasena = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/;
        if (!regexContrasena.test(contrasenaNueva)) {
            return res.status(400).json({ mensaje: 'La contraseña debe tener al menos 8 caracteres, una letra mayúscula, un número y un carácter especial.' });
        }

        const usuario = await Usuario.findById(req.usuario._id);

        // Validar que la contraseña actual sea correcta para autorizar el cambio
        const coincide = await usuario.matchPassword(contrasenaActual);
        if (!coincide) {
            return res.status(401).json({ mensaje: 'La contraseña actual es incorrecta' });
        }

        // Asignar nueva contraseña (el middleware 'pre-save' del modelo la hasheará)
        usuario.contrasena = contrasenaNueva;
        await usuario.save();

        res.json({ mensaje: 'Contraseña actualizada correctamente' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al cambiar la contraseña', error: error.message });
    }
});

/**
 * @route DELETE /api/perfil/eliminar-cuenta
 * @desc Borra de forma permanente la cuenta y todo el contenido asociado (Limpieza Profunda).
 * @access Privado (JWT)
 */
router.delete('/eliminar-cuenta', proteger, restringirBloqueadoMod, async (req, res) => {
    try {
        // 'deepCleanupUser' se encarga de borrar publicaciones, comentarios, likes, archivos, etc.
        await deepCleanupUser(req.usuario._id);
        res.json({ mensaje: 'Cuenta eliminada correctamente' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar la cuenta', error: error.message });
    }
});

export default router;

