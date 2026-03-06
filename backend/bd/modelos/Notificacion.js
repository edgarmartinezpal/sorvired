import mongoose from 'mongoose';

/**
 * Esquema de Notificación para la base de datos MongoDB.
 * Registra eventos de interés para los usuarios (likes, comentarios, seguimientos, etc.),
 * permitiendo generar alertas en tiempo real o diferidas.
 */
const notificacionSchema = new mongoose.Schema({
    // Categoría del evento que dispara la notificación
    tipo: {
        type: String,
        enum: ['like', 'comentario', 'seguimiento', 'compartir', 'transcripcion'],
        required: true,
    },
    // Usuario que origina la acción (ej: quien da el like)
    emisor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
    },
    // Usuario destinado a recibir la notificación
    receptor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
    },
    // ID del objeto relacionado con la notificación (ID de Publicación, Comentario, etc.)
    referencia: {
        type: mongoose.Schema.Types.ObjectId,
    },
    // Estado de lectura del usuario receptor
    leida: {
        type: Boolean,
        default: false,
    },
}, {
    // Gestión automática de marcas de tiempo
    timestamps: true
});

// Creación del modelo 'Notificacion'
const Notificacion = mongoose.model('Notificacion', notificacionSchema);

export default Notificacion;
