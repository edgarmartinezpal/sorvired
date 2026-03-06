import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

/**
 * Esquema de Usuario para la base de datos MongoDB.
 * Define la estructura de los perfiles de usuario, incluyendo credenciales,
 * biografía, relaciones sociales y estados de seguridad/verificación.
 */
const userSchema = new mongoose.Schema({
  // Nombre de usuario único para identificación y perfil
  nombre: {
    type: String,
    required: true,
    unique: true,
  },
  // Correo electrónico único para comunicación y recuperación de cuenta
  correo: {
    type: String,
    required: true,
    unique: true,
  },
  // Contraseña (almacenada como hash mediante bcrypt)
  contrasena: {
    type: String,
    required: true,
  },
  // URL o ruta al avatar del usuario (imagen de perfil)
  avatar: {
    type: String,
    default: '/avatar-edtrick.png',
  },
  // Biografía corta o descripción del usuario
  bio: {
    type: String,
    default: '',
    maxlength: 300,
  },
  // Lista de referencias a otros usuarios que siguen a este usuario
  seguidores: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
  }],
  // Lista de referencias a otros usuarios a los que este usuario sigue
  seguidos: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
  }],
  // Roles del usuario para control de acceso (RBAC)
  rols: {
    type: [String],
    required: true,
    enum: ['creador', 'admin', 'mod', 'usuario'],
    default: ['usuario'],
  },
  // Usuarios bloqueados por este usuario para evitar interacción
  bloqueados: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
  }],
  // Indica si el usuario ha sido bloqueado por un moderador o administrador
  bloqueadoMod: {
    type: Boolean,
    default: false,
  },
  // Estado de verificación de la cuenta (por correo o identidad)
  verificado: {
    type: Boolean,
    default: false,
  },
  // Token temporal utilizado para procesos de verificación
  verificacionToken: {
    type: String,
  },
}, {
  // Añade automáticamente campos createdAt y updatedAt
  timestamps: true
});

/**
 * Middleware 'pre' que se ejecuta antes de guardar un usuario.
 * Se encarga de hashear la contraseña si ha sido modificada, utilizando salt rounds.
 */
userSchema.pre('save', async function (next) {
  // Si la contraseña no ha cambiado, continuamos sin hacer nada
  if (!this.isModified('contrasena')) next();

  // Generamos un salt (semilla) de 10 rondas para el hashing
  const salt = await bcrypt.genSalt(10);
  // Reemplazamos la contraseña en texto claro por su versión hash
  this.contrasena = await bcrypt.hash(this.contrasena, salt);

  next();
});

/**
 * Método de esquema para comparar contraseñas recibidas (login) con el hash almacenado.
 * @param {string} contrasena - Contraseña ingresada por el usuario en texto claro.
 * @returns {Promise<boolean>} True si coinciden, false de lo contrario.
 */
userSchema.methods.matchPassword = async function (contrasena) {
  return await bcrypt.compare(contrasena, this.contrasena);
}

// Creamos el modelo 'Usuario' a partir del esquema
const userModel = mongoose.model('Usuario', userSchema);

export default userModel;