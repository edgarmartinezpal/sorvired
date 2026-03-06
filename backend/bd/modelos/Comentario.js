import mongoose from 'mongoose';

/**
 * Esquema de Comentario para la base de datos MongoDB.
 * Permite a los usuarios interactuar con las publicaciones mediante texto y multimedia,
 * soportando niveles de respuesta (comentarios anidados).
 */
const comentarioSchema = new mongoose.Schema({
    // Referencia al usuario que redactó el comentario
    autor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
    },
    // Referencia a la publicación a la que pertenece este comentario
    publicacion: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Publicacion',
        required: true,
    },
    // Texto del comentario
    texto: {
        type: String,
        default: '',
        maxlength: 500,
    },
    // Archivos multimedia adjuntos al comentario
    archivos: [{
        url: { type: String, required: true },
        tipo: { type: String, enum: ['imagen', 'video', 'audio'], required: true },
        nombre: { type: String, required: true },
    }],
    // Referencia opcional a otro comentario (si es una respuesta)
    padre: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Comentario',
        default: null,
    },
}, {
    // Gestión automática de marcas de tiempo
    timestamps: true
});

// Creación del modelo 'Comentario'
const Comentario = mongoose.model('Comentario', comentarioSchema);

export default Comentario;
