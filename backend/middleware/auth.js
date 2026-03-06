import dotenv from 'dotenv';
dotenv.config();
import Usuario from '../bd/modelos/Usuario.js';
import jwt from 'jsonwebtoken';

/**
 * Middleware para proteger rutas mediante autenticación JWT.
 * Verifica la presencia de un token válido en los encabezados de la petición
 * y adjunta el objeto usuario a 'req.usuario' si es correcto.
 */
const proteger = async (req, res, next) => {
    // Comprobar si existe el encabezado de autorización y si sigue el formato 'Bearer token'
    if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer'))
        return res.status(401).json({ mensaje: 'No autorizado, falta el token' });

    // Extraer el token de la cadena 'Bearer <token>'
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(401).json({ mensaje: 'No autorizado, falta el token' });
    } else {
        try {
            // Decodificar y verificar el token usando la clave secreta del entorno
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Buscar al usuario en la base de datos excluyendo la contraseña por seguridad
            const usuario = await Usuario.findById(decoded.id).select('-contrasena');

            // Si el usuario no existe (pudo ser borrado), denegar acceso
            if (!usuario) {
                return res.status(401).json({ mensaje: 'Usuario no encontrado' });
            }

            // Adjuntar el usuario a la petición para que esté disponible en los controladores
            req.usuario = usuario;
            return next();
        } catch (error) {
            // El token es inválido, ha expirado o ha sido manipulado
            return res.status(401).json({ mensaje: 'Token inválido' });
        }
    }
};

export default proteger;