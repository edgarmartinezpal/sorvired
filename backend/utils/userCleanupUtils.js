import Usuario from '../bd/modelos/Usuario.js';
import Publicacion from '../bd/modelos/Publicacion.js';
import Comentario from '../bd/modelos/Comentario.js';
import Mensaje from '../bd/modelos/Mensaje.js';
import Conversacion from '../bd/modelos/Conversacion.js';
import Notificacion from '../bd/modelos/Notificacion.js';
import { borrarArchivo } from './archivoUtils.js';

/**
 * SISTEMA DE LIMPIEZA PROFUNDA (BORRADO DEFINITIVO)
 * Se encarga de eliminar rastro alguno del usuario en la base de datos y en el disco físico.
 * Este proceso es irreversible y se ejecuta tanto por petición del usuario como por sanción (Admin/Mod).
 * @param {string} userId - ID del usuario objetivo.
 */
export const deepCleanupUser = async (userId) => {
    console.log(`[deepCleanupUser] Iniciando purga total de datos para: ${userId}`);

    try {
        const usuario = await Usuario.findById(userId);
        if (!usuario) return;

        // 0. Archivos Multimedia: Fotos de perfil
        if (usuario.avatar && !usuario.avatar.startsWith('http')) {
            borrarArchivo(usuario.avatar);
        }

        // 1. PUBLICACIONES Y SUS DEPENDENCIAS
        const publicaciones = await Publicacion.find({ autor: userId });
        const pubIds = publicaciones.map(p => p._id);

        // Borrado de adjuntos en comentarios asociados a sus posts
        const comentariosEnSusPubs = await Comentario.find({ publicacion: { $in: pubIds } });
        for (const com of comentariosEnSusPubs) {
            if (com.archivos && com.archivos.length > 0) {
                com.archivos.forEach(arc => borrarArchivo(arc.url));
            }
        }
        await Comentario.deleteMany({ publicacion: { $in: pubIds } });

        // Borrado de adjuntos de sus posts y los documentos de post
        for (const pub of publicaciones) {
            if (pub.archivos && pub.archivos.length > 0) {
                pub.archivos.forEach(arc => borrarArchivo(arc.url));
            }
            await pub.deleteOne();
        }

        // 2. ACTIVIDAD SOCIAL (Comentarios realizados por él)
        const comentariosDelUsuario = await Comentario.find({ autor: userId });
        for (const com of comentariosDelUsuario) {
            if (com.archivos && com.archivos.length > 0) {
                com.archivos.forEach(arc => borrarArchivo(arc.url));
            }
            await com.deleteOne();
        }

        // 3. MENSAJERÍA PRIVADA Y GRUPAL
        // Si el usuario se borra, se destruyen las conversaciones donde participa (política de Sorvired)
        const conversaciones = await Conversacion.find({ participantes: userId });
        for (const conv of conversaciones) {
            const mensajesConv = await Mensaje.find({ conversacion: conv._id });
            for (const msg of mensajesConv) {
                if (msg.archivos && msg.archivos.length > 0) {
                    msg.archivos.forEach(arc => borrarArchivo(arc.url));
                }
            }
            await Mensaje.deleteMany({ conversacion: conv._id });
            await conv.deleteOne();
        }

        // Limpieza de mensajes huérfanos fuera de conversaciones identificadas
        const mensajesHuérfanos = await Mensaje.find({ remitente: userId });
        for (const msg of mensajesHuérfanos) {
            if (msg.archivos && msg.archivos.length > 0) {
                msg.archivos.forEach(arc => borrarArchivo(arc.url));
            }
            await msg.deleteOne();
        }

        // 4. NOTIFICACIONES
        await Notificacion.deleteMany({ $or: [{ emisor: userId }, { receptor: userId }] });

        // 5. INTERACCIONES (Limpieza de referencias en posts de terceros)
        await Publicacion.updateMany({ likes: userId }, { $pull: { likes: userId } });
        await Publicacion.updateMany({ guardados: userId }, { $pull: { guardados: userId } });

        // 6. REDES DE SEGUIMIENTO (Followers/Following)
        await Usuario.updateMany({ seguidores: userId }, { $pull: { seguidores: userId } });
        await Usuario.updateMany({ seguidos: userId }, { $pull: { seguidos: userId } });

        // 7. ELIMINACIÓN FINAL DEL DOCUMENTO DE IDENTIDAD
        await usuario.deleteOne();

        console.log(`✅ [deepCleanupUser] Purga completada para: ${userId}`);
    } catch (error) {
        console.error(`❌ [deepCleanupUser] Fallo en limpieza profunda:`, error.message);
        throw error;
    }
};
