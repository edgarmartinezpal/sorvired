import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

/**
 * CONFIGURACIÓN DE CORREO SALIENTE
 * Utiliza Gmail por defecto. Requiere variables de entorno EMAIL_USER y EMAIL_PASS.
 */
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS, // Contraseña de aplicación
    },
    tls: {
        rejectUnauthorized: false
    }
});

/**
 * SISTEMA DE VERIFICACIÓN POR EMAIL
 * Envía un enlace de activación único al registrarse un nuevo usuario.
 * @param {string} correo - Destinatario.
 * @param {string} nombre - Nombre del destinatario.
 * @param {string} token - Identificador único de verificación.
 */
export const enviarEmailVerificacion = async (correo, nombre, token) => {
    const urlVerificacion = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/api/usuarios/verificar/${token}`;

    const mailOptions = {
        from: `"Sorvired" <${process.env.EMAIL_USER}>`,
        to: correo,
        subject: 'Verifica tu cuenta en Sorvired',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <h2 style="color: #1A56DB; text-align: center;">¡Bienvenido a Sorvired, ${nombre}!</h2>
                <p style="font-size: 16px; color: #333;">Gracias por registrarte. Para activar tu cuenta y empezar a compartir, haz clic en el siguiente botón:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${urlVerificacion}" style="background-color: #1A56DB; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Verificar mi cuenta</a>
                </div>
                <p style="font-size: 14px; color: #666;">Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
                <p style="font-size: 14px; color: #1A56DB; word-break: break-all;">${urlVerificacion}</p>
                <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="font-size: 12px; color: #999; text-align: center;">Este es un mensaje automático, por favor no respondas a este correo.</p>
            </div>
        `,
    };

    try {
        await transporter.sendMail(mailOptions);
    } catch (error) {
        console.error(`[Email] Error al enviar correo a ${correo}:`, error);
        throw new Error('No se pudo enviar el correo de verificación');
    }
};
