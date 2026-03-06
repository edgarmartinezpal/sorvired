import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import Usuario from '../bd/modelos/Usuario.js';
import jwt from 'jsonwebtoken';
import proteger from '../middleware/auth.js';
import { limitadorAuth } from '../middleware/rateLimiter.js';
import { enviarEmailVerificacion } from '../utils/emailUtils.js';
import crypto from 'crypto';

const router = express.Router();

/**
 * @route POST /api/auth/registrar
 * @desc Registra un nuevo usuario en la plataforma.
 * @access Público (con límite de peticiones)
 */
router.post('/registrar', limitadorAuth, async (req, res) => {
    // Validar que se hayan enviado datos en el cuerpo de la petición
    if (!req.body) return res.status(400).json({ mensaje: 'No enviaste ningún dato a través del body' });

    const { nombre, correo, contrasena } = req.body;
    try {
        // Comprobar campos obligatorios
        if (!nombre || !correo || !contrasena) {
            return res.status(400).json({ mensaje: 'Por favor, completa todos los campos' });
        }

        /**
         * Validación de complejidad de contraseña: 
         * - Al menos 8 caracteres
         * - Al menos una mayúscula
         * - Al menos un número
         * - Al menos un carácter especial
         */
        const regexContrasena = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/;
        if (!regexContrasena.test(contrasena)) {
            return res.status(400).json({ mensaje: 'La contraseña debe tener al menos 8 caracteres, una letra mayúscula, un número y un carácter especial.' });
        }

        // Verificar si el usuario o correo ya están registrados para evitar duplicados
        const usuarioExistente = await Usuario.findOne({ $or: [{ correo }, { nombre }] });
        if (usuarioExistente) {
            return res.status(400).json({ mensaje: 'El nombre de usuario o el correo ya están en uso' });
        }

        // Generar un token único para la verificación de cuenta por correo
        const verificacionToken = crypto.randomBytes(32).toString('hex');

        // Crear instancia del nuevo usuario (la contraseña se hashea en el modelo Usuario.js)
        const nuevoUsuario = new Usuario({
            nombre,
            correo,
            contrasena,
            verificado: false, // Por defecto requiere validación de correo
            verificacionToken
        });
        await nuevoUsuario.save();

        /**
         * Proceso de envío de email de bienvenida y verificación.
         * Se maneja en un try-catch independiente para no invalidar el registro si falla el servidor de correo,
         * aunque se informa al usuario del problema.
         */
        try {
            await enviarEmailVerificacion(correo, nombre, verificacionToken);
            res.status(201).json({ mensaje: 'Registro iniciado. Por favor, revisa tu correo para verificar tu cuenta.' });
        } catch (emailErr) {
            console.error('Error enviando email en registro:', emailErr);
            res.status(201).json({ mensaje: 'Usuario registrado pero hubo un problema al enviar el correo. Contacta con soporte.' });
        }
    } catch (error) {
        res.status(500).json({ mensaje: 'Error del servidor al registrar usuario', error });
    }
});

/**
 * @route GET /api/auth/verificar/:token
 * @desc Activa la cuenta de un usuario mediante su token de verificación.
 * @access Público (invocado desde el enlace del correo)
 */
router.get('/verificar/:token', async (req, res) => {
    const { token } = req.params;
    try {
        // Buscar el usuario asociado al token proporcionado
        const usuario = await Usuario.findOne({ verificacionToken: token });
        if (!usuario) {
            return res.status(400).send('<h1>Error de Verificación</h1><p>El enlace es inválido o ya ha expirado.</p>');
        }

        // Actualizar estado de verificación y limpiar el token usado
        usuario.verificado = true;
        usuario.verificacionToken = undefined;
        await usuario.save();

        // Generar token JWT para permitir el acceso inmediato tras verificar
        const jwtToken = generarToken(usuario._id);

        /**
         * Respuesta visual informativa para el navegador.
         * Incluye scripts para manejar la sesión en el cliente (si procede).
         */
        res.send(`
            <div style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
                <h1 style="color: #1A56DB;">¡Cuenta verificada con éxito!</h1>
                <p>Tu cuenta ha sido activada. Ahora puedes cerrar esta ventana y entrar en la aplicación.</p>
                <script>
                    localStorage.setItem('token', '${jwtToken}');
                    setTimeout(() => { window.location.href = '/login'; }, 3000);
                </script>
            </div>
        `);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al verificar cuenta', error });
    }
});

/**
 * @route POST /api/auth/login
 * @desc Autentica a un usuario y devuelve un token JWT.
 * @access Público (con límite de peticiones)
 */
router.post('/login', limitadorAuth, async (req, res) => {
    if (!req.body) return res.status(400).json({ mensaje: 'No enviaste ningún dato a través del body' });

    const { correo, contrasena } = req.body;
    try {
        if (!correo || !contrasena) {
            return res.status(400).json({ mensaje: 'Por favor, completa todos los campos' });
        }

        // Buscar usuario por correo y validar contraseña mediante el método de instancia matchPassword
        const usuario = await Usuario.findOne({ correo });
        if (usuario && await usuario.matchPassword(contrasena)) {
            // Impedir acceso si no ha verificado su correo
            if (!usuario.verificado) {
                return res.status(403).json({ mensaje: 'Por favor, verifica tu correo electrónico antes de iniciar sesión.' });
            }
            // Generar y devolver el token de sesión
            const token = generarToken(usuario._id);
            res.status(200).json({ mensaje: 'Inicio de sesión exitoso', token });
        } else {
            res.status(401).json({ mensaje: 'Credenciales inválidas' });
        }
    } catch (error) {
        res.status(500).json({ mensaje: 'Error en el servidor', error });
    }
});

/**
 * @route GET /api/auth/yo
 * @desc Obtiene los datos del perfil del usuario autenticado actualmente.
 * @access Privado (Requiere JWT)
 */
router.get('/yo', proteger, async (req, res) => {
    // req.usuario es inyectado por el middleware 'proteger'
    res.status(200).json(req.usuario);
});

/**
 * Función auxiliar para generar un JWT firmado.
 * @param {string} id - ID del usuario de MongoDB.
 * @returns {string} Token JWT firmado.
 */
const generarToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
}

export default router;
