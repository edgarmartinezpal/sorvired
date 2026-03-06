import mongoose from 'mongoose';

/**
 * Esquema de Mensaje para la base de datos MongoDB.
 * Define la estructura de los mensajes individuales dentro de una conversación,
 * permitiendo texto, multimedia, compartición de publicaciones y respuestas.
 */
const mensajeSchema = new mongoose.Schema(
  {
    // Referencia a la conversación (chat) a la que pertenece este mensaje
    conversacion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversacion',
      required: true,
    },
    // Referencia al usuario que envía el mensaje
    remitente: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
    },
    // Contenido de texto del mensaje
    texto: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000,
    },
    // Lista de usuarios que han visualizado este mensaje
    leidoPor: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
      },
    ],
    // Indica si el contenido del mensaje ha sido modificado tras su envío
    editado: {
      type: Boolean,
      default: false,
    },
    // Referencia a una publicación si el mensaje es una compartición de contenido
    publicacionCompartida: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Publicacion',
      default: null,
    },
    // Archivos multimedia adjuntos al mensaje
    archivos: [{
      url: { type: String, required: true },
      tipo: { type: String, enum: ['imagen', 'video', 'audio'], required: true },
      nombre: { type: String, required: true },
    }],
    // Referencia a otro mensaje si este es una respuesta directa a uno previo
    respuestaA: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mensaje',
      default: null,
    },
  },
  {
    // Gestión automática de marcas de tiempo para orden cronológico
    timestamps: true,
  }
);

// Índice compuesto para optimizar la carga de mensajes por chat ordenados por fecha
mensajeSchema.index({ conversacion: 1, createdAt: 1 });

// Creación del modelo 'Mensaje'
const Mensaje = mongoose.model('Mensaje', mensajeSchema);

export default Mensaje;

