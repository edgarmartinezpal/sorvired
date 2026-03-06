import mongoose from 'mongoose';

/**
 * Esquema de Publicación para la base de datos MongoDB.
 * Representa el contenido compartido por los usuarios, incluyendo texto,
 * archivos multimedia, transcripciones y registros de interacción (likes/guardados).
 */
const publicacionSchema = new mongoose.Schema({
    // Referencia al usuario que creó la publicación
    autor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
    },
    // Contenido de texto de la publicación
    texto: {
        type: String,
        required: true,
        maxlength: 2000,
    },
    // Arreglo de objetos que representan archivos adjuntos (imágenes, videos, audios)
    archivos: [{
        // URL de acceso al archivo (almacenado localmente o en la nube)
        url: { type: String, required: true },
        // Categoría del archivo para manejo en el frontend
        tipo: { type: String, enum: ['imagen', 'video', 'audio'], required: true },
        // Nombre original o identificador del archivo
        nombre: { type: String, required: true },
    }],
    // Texto extraído mediante IA de archivos de audio o video adjuntos
    transcripcion: {
        type: String,
        default: '',
    },
    // Lista de usuarios que han reaccionado con 'me gusta' a la publicación
    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
    }],
    // Lista de usuarios que han guardado la publicación en su colección personal
    guardados: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
    }],
}, {
    // Gestión automática de createdAt y updatedAt
    timestamps: true
});

// Creación del modelo 'Publicacion'
const Publicacion = mongoose.model('Publicacion', publicacionSchema);

export default Publicacion;
