import mongoose from 'mongoose';

/**
 * Esquema de Conversación para la base de datos MongoDB.
 * Gestiona los hilos de chat entre usuarios, permitiendo chats directos (1-a-1)
 * o chats grupales.
 */
const conversacionSchema = new mongoose.Schema(
  {
    // Lista de usuarios que forman parte de la conversación
    participantes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
      },
    ],
    // Define si la conversación es un grupo o un chat privado entre dos personas
    esGrupo: {
      type: Boolean,
      default: false,
    },
    // Nombre identificativo del grupo (solo si esGrupo es true)
    nombreGrupo: {
      type: String,
      trim: true,
      default: '',
    },
    // Usuario que creó la conversación/grupo
    creador: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
    },
    // Fecha del último mensaje enviado para ordenar la lista de chats
    ultimaActividad: {
      type: Date,
      default: Date.now,
    },
  },
  {
    // Gestión automática de marcas de tiempo
    timestamps: true,
  }
);

/**
 * Índice para optimizar la búsqueda de chats en los que participa un usuario,
 * ordenándolos por los más activos recientemente.
 */
conversacionSchema.index({ participantes: 1, ultimaActividad: -1 });

// Creación del modelo 'Conversacion'
const Conversacion = mongoose.model('Conversacion', conversacionSchema);

export default Conversacion;

