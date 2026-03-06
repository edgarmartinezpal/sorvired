import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Configuración de rutas base usando módulos ES para compatibilidad de directorios
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─────────────────────────────────────────────────────────────────────────────
// CONFIGURACIÓN DE RUTAS DE ALMACENAMIENTO
// Los archivos se guardan en la carpeta 'public' del frontend para que 
// Next.js pueda servirlos estáticamente de forma inmediata.
// ─────────────────────────────────────────────────────────────────────────────

const destinoPublicaciones = path.join(__dirname, '../../frontend/public/publicaciones');
const destinoFotosPerfil = path.join(__dirname, '../../frontend/public/fotos_de_perfil');
const destinoMensajes = path.join(__dirname, '../../frontend/public/mensajes');
const destinoComentarios = path.join(__dirname, '../../frontend/public/comentarios');

// Asegurar la existencia de los directorios de carga de forma recursiva al iniciar el servidor
const rutasDestino = [destinoPublicaciones, destinoFotosPerfil, destinoMensajes, destinoComentarios];
rutasDestino.forEach(ruta => {
    if (!fs.existsSync(ruta)) fs.mkdirSync(ruta, { recursive: true });
});

// ─────────────────────────────────────────────────────────────────────────────
// FILTROS Y VALIDACIONES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Filtro general para archivos multimedia (imágenes, vídeos y audios).
 * Utilizado por publicaciones, mensajes y comentarios.
 */
const filtroMultimedia = (req, file, cb) => {
    const tiposPermitidos = {
        'image/jpeg': true, 'image/png': true, 'image/gif': true, 'image/webp': true,
        'video/mp4': true, 'video/webm': true,
        'audio/mpeg': true, 'audio/mp3': true, 'audio/wav': true, 'audio/ogg': true,
    };

    if (tiposPermitidos[file.mimetype]) {
        cb(null, true);
    } else {
        cb(new Error('Tipo de archivo no permitido. Solo se aceptan imágenes, vídeos y audios.'), false);
    }
};

/**
 * Filtro exclusivo para imágenes. Utilizado principalmente para fotos de perfil y portadas.
 */
const filtroImagenes = (req, file, cb) => {
    const tiposPermitidos = {
        'image/jpeg': true, 'image/png': true, 'image/gif': true, 'image/webp': true,
    };

    if (tiposPermitidos[file.mimetype]) {
        cb(null, true);
    } else {
        cb(new Error('Solo se permiten imágenes (jpg, png, gif, webp).'), false);
    }
};

/**
 * Función personalizada para generar nombres de archivo únicos.
 * Estructura: IDUsuario_Timestamp_NombreOriginal.ext
 */
const generarNombre = (req, file, cb) => {
    const userId = req.usuario._id;
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    // Limpiar el nombre original de espacios para evitar errores en URLs
    const nombreBase = path.basename(file.originalname, ext).replace(/\s+/g, '_');
    cb(null, `${userId}_${timestamp}_${nombreBase}${ext}`);
};

// ─────────────────────────────────────────────────────────────────────────────
// CONFIGURACIONES MULTER (STORAGES Y UPLOADS)
// ─────────────────────────────────────────────────────────────────────────────

// Configuración para PUBLICACIONES
const storagePublicaciones = multer.diskStorage({
    destination: (req, file, cb) => cb(null, destinoPublicaciones),
    filename: generarNombre,
});
const upload = multer({
    storage: storagePublicaciones,
    fileFilter: filtroMultimedia,
    limits: { fileSize: 50 * 1024 * 1024 }, // Límite de 50MB para video/audio pesado
});

// Configuración para FOTOS DE PERFIL (Avatares)
const storageAvatar = multer.diskStorage({
    destination: (req, file, cb) => cb(null, destinoFotosPerfil),
    filename: generarNombre,
});
const uploadAvatar = multer({
    storage: storageAvatar,
    fileFilter: filtroImagenes,
    limits: { fileSize: 5 * 1024 * 1024 }, // Límite de 5MB por eficiencia
});

// Configuración para MENSAJES PRIVADOS
const storageMensajes = multer.diskStorage({
    destination: (req, file, cb) => cb(null, destinoMensajes),
    filename: generarNombre,
});
const uploadMensaje = multer({
    storage: storageMensajes,
    fileFilter: filtroMultimedia,
    limits: { fileSize: 20 * 1024 * 1024 }, // Límite de 20MB
});

// Configuración para COMENTARIOS
const storageComentarios = multer.diskStorage({
    destination: (req, file, cb) => cb(null, destinoComentarios),
    filename: generarNombre,
});
const uploadComentario = multer({
    storage: storageComentarios,
    fileFilter: filtroMultimedia,
    limits: { fileSize: 20 * 1024 * 1024 }, // Límite de 20MB
});

// Exportar configuraciones para uso en rutas
export default upload;
export { uploadAvatar, uploadMensaje, uploadComentario };
