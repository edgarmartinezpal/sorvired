import express from 'express';
import Usuario from '../bd/modelos/Usuario.js';
import Publicacion from '../bd/modelos/Publicacion.js';
import Comentario from '../bd/modelos/Comentario.js';
import Notificacion from '../bd/modelos/Notificacion.js';
import proteger from '../middleware/auth.js';
import { esMod, verificarJerarquia } from '../middleware/rolMiddleware.js';
import { uploadAvatar } from '../middleware/upload.js';
import { borrarArchivo } from '../utils/archivoUtils.js';
import { deepCleanupUser } from '../utils/userCleanupUtils.js';

const router = express.Router();

/**
 * SEGURIDAD DE RUTA:
 * Todos los endpoints de este archivo requieren estar logueado y poseer el rol 'mod' o superior.
 */
router.use(proteger, esMod);

/**
 * @route DELETE /api/mod/publicaciones/:id
 * @desc Elimina una publicación por motivos de moderación.
 * Se verifica la jerarquía para evitar que un moderador borre contenido de un administrador.
 */
router.delete('/publicaciones/:id', async (req, res) => {
    try {
        const publicacion = await Publicacion.findById(req.params.id).populate('autor', 'rols');
        if (!publicacion) return res.status(404).json({ mensaje: 'Publicación no encontrada' });

        // Un moderador no puede borrar publicaciones de administradores o creadores
        const esAutorPropio = publicacion.autor?._id?.toString() === req.usuario._id.toString();
        if (!esAutorPropio && verificarJerarquia(req, res, publicacion.autor?.rols || [])) return;

        // Limpieza de archivos multimedia asociados
        if (publicacion.archivos && publicacion.archivos.length > 0) {
            publicacion.archivos.forEach(archivo => borrarArchivo(archivo.url));
        }

        await Comentario.deleteMany({ publicacion: publicacion._id });
        await Notificacion.deleteMany({ referencia: publicacion._id });
        await publicacion.deleteOne();

        res.json({ mensaje: 'Publicación eliminada por moderación' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar la publicación', error: error.message });
    }
});

/**
 * @route PUT /api/mod/publicaciones/:id/texto
 * @desc Edita el texto de una publicación ajena (Censura o corrección).
 */
router.put('/publicaciones/:id/texto', async (req, res) => {
    try {
        const { texto } = req.body;
        if (!texto || texto.trim().length === 0) return res.status(400).json({ mensaje: 'El texto es obligatorio' });
        if (texto.length > 2000) return res.status(400).json({ mensaje: 'El texto no puede superar los 2000 caracteres' });

        const publicacion = await Publicacion.findById(req.params.id).populate('autor', 'rols');
        if (!publicacion) return res.status(404).json({ mensaje: 'Publicación no encontrada' });

        const esAutorPropio = publicacion.autor?._id?.toString() === req.usuario._id.toString();
        if (!esAutorPropio && verificarJerarquia(req, res, publicacion.autor?.rols || [])) return;

        publicacion.texto = texto.trim();
        await publicacion.save();
        await publicacion.populate('autor', 'nombre avatar');

        res.json(publicacion);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al editar el texto', error: error.message });
    }
});

/**
 * @route PUT /api/mod/publicaciones/:id/transcripcion
 * @desc Modifica manualmente la transcripción de un audio o vídeo.
 */
router.put('/publicaciones/:id/transcripcion', async (req, res) => {
    try {
        const { transcripcion } = req.body;
        const publicacion = await Publicacion.findById(req.params.id).populate('autor', 'rols');
        if (!publicacion) return res.status(404).json({ mensaje: 'Publicación no encontrada' });

        const esAutorPropio = publicacion.autor?._id?.toString() === req.usuario._id.toString();
        if (!esAutorPropio && verificarJerarquia(req, res, publicacion.autor?.rols || [])) return;

        publicacion.transcripcion = transcripcion || '';
        await publicacion.save();
        await publicacion.populate('autor', 'nombre avatar');

        res.json(publicacion);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al editar la transcripción', error: error.message });
    }
});

/**
 * @route DELETE /api/mod/comentarios/:id
 * @desc Borra un comentario y todas sus respuestas de forma recursiva.
 */
router.delete('/comentarios/:id', async (req, res) => {
    try {
        const comentario = await Comentario.findById(req.params.id).populate('autor', 'rols');
        if (!comentario) return res.status(404).json({ mensaje: 'Comentario no encontrado' });

        const esAutorPropio = comentario.autor?._id?.toString() === req.usuario._id.toString();
        if (!esAutorPropio && verificarJerarquia(req, res, comentario.autor?.rols || [])) return;

        // Función auxiliar para limpieza profunda en hilos de comentarios
        const borrarHijosRecursivo = async (parentId) => {
            const hijos = await Comentario.find({ padre: parentId });
            for (const hijo of hijos) {
                if (hijo.archivos && hijo.archivos.length > 0) {
                    for (const arc of hijo.archivos) await borrarArchivo(arc.url);
                }
                await borrarHijosRecursivo(hijo._id);
                await hijo.deleteOne();
            }
        };

        if (comentario.archivos && comentario.archivos.length > 0) {
            for (const arc of comentario.archivos) await borrarArchivo(arc.url);
        }

        await borrarHijosRecursivo(comentario._id);
        await comentario.deleteOne();

        res.json({ mensaje: 'Comentario eliminado por moderación', comentarioId: req.params.id });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar el comentario', error: error.message });
    }
});

/**
 * @route PUT /api/mod/usuarios/:id/perfil
 * @desc Permite a moderación limpiar un perfil (nombre inapropiado, bio ofensiva o avatar).
 */
router.put('/usuarios/:id/perfil', uploadAvatar.single('avatar'), async (req, res) => {
    try {
        const usuarioObjetivo = await Usuario.findById(req.params.id);
        if (!usuarioObjetivo) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

        if (verificarJerarquia(req, res, usuarioObjetivo.rols)) return;

        const actualizaciones = {};
        if (req.body.nombre) actualizaciones.nombre = req.body.nombre;
        if (req.body.bio !== undefined) actualizaciones.bio = req.body.bio;

        if (req.file) {
            if (usuarioObjetivo.avatar && !usuarioObjetivo.avatar.startsWith('http')) {
                borrarArchivo(usuarioObjetivo.avatar);
            }
            actualizaciones.avatar = `/fotos_de_perfil/${req.file.filename}`;
        }

        if (Object.keys(actualizaciones).length === 0) {
            return res.status(400).json({ mensaje: 'No se enviaron datos para actualizar' });
        }

        const usuario = await Usuario.findByIdAndUpdate(
            req.params.id,
            actualizaciones,
            { new: true }
        ).select('-contrasena -__v');

        res.json(usuario);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al actualizar el perfil', error: error.message });
    }
});

/**
 * @route DELETE /api/mod/usuarios/:id
 * @desc Eliminación total de cuenta por infracciones graves.
 */
router.delete('/usuarios/:id', async (req, res) => {
    try {
        const usuario = await Usuario.findById(req.params.id);
        if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

        if (verificarJerarquia(req, res, usuario.rols)) return;

        await deepCleanupUser(usuario._id);
        res.json({ mensaje: 'Cuenta eliminada definitivamente por moderación' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar la cuenta', error: error.message });
    }
});

/**
 * @route POST /api/mod/usuarios/:id/bloquear
 * @desc Bloqueo de moderación: El usuario pierde acceso a casi todas las funciones sociales.
 */
router.post('/usuarios/:id/bloquear', async (req, res) => {
    try {
        const usuario = await Usuario.findById(req.params.id);
        if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

        if (verificarJerarquia(req, res, usuario.rols)) return;

        usuario.bloqueadoMod = true;
        await usuario.save();

        res.json({ mensaje: 'Cuenta bloqueada correctamente', usuario });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al bloquear la cuenta', error: error.message });
    }
});

/**
 * @route DELETE /api/mod/usuarios/:id/bloquear
 * @desc Levanta el bloqueo de moderación.
 */
router.delete('/usuarios/:id/bloquear', async (req, res) => {
    try {
        const usuario = await Usuario.findById(req.params.id);
        if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

        if (verificarJerarquia(req, res, usuario.rols)) return;

        usuario.bloqueadoMod = false;
        await usuario.save();

        res.json({ mensaje: 'Cuenta desbloqueada correctamente', usuario });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al desbloquear la cuenta', error: error.message });
    }
});

export default router;
