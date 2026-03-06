import rateLimit from 'express-rate-limit';

/**
 * Función auxiliar para generar un mensaje de error personalizado para el límite de peticiones (429).
 * @param {string} tipo - El nombre de la acción sobre la cual se está aplicando el límite.
 * @returns {function} Función de manejo de Express para responder con el error.
 */
const mensaje429 = (tipo) => (req, res) => {
    res.status(429).json({
        mensaje: `Demasiadas peticiones${tipo ? ` (${tipo})` : ''}. Espera un momento antes de continuar.`,
    });
};

// ── Limitadores por categoría ───────────────────────────────────────────────
// Se definen diferentes umbrales según la criticidad o el potencial de abuso de la acción.

/** 
 * Límite para Mensajes en chat: 10 mensajes por minuto.
 * Previene el spam en conversaciones privadas y grupales.
 */
export const limitadorMensajes = rateLimit({
    windowMs: 60 * 1000, // Ventana de 1 minuto
    max: 10,             // Máximo 10 peticiones
    standardHeaders: true,
    legacyHeaders: false,
    handler: mensaje429('mensajes'),
});

/** 
 * Límite para Acciones rápidas (like, guardar, seguir, bloquear): 10 acciones por minuto.
 * Evita la automatización de interacciones sociales.
 */
export const limitadorAcciones = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: mensaje429('acciones'),
});

/** 
 * Límite para Publicaciones: 10 publicaciones cada 10 minutos.
 * Controla el flujo de contenido nuevo en la red.
 */
export const limitadorPublicaciones = rateLimit({
    windowMs: 10 * 60 * 1000, // Ventana de 10 minutos
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: mensaje429('publicaciones'),
});

/** 
 * Límite para Comentarios: 10 comentarios por minuto.
 */
export const limitadorComentarios = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: mensaje429('comentarios'),
});

/** 
 * Límite para Ajustes / perfil: 5 cambios de configuración cada 5 minutos.
 * Evita cambios masivos o intentos de fuerza bruta en edición de perfil.
 */
export const limitadorAjustes = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: mensaje429('ajustes'),
});

/** 
 * Límite para Auth (login/registro): 10 intentos cada 15 minutos.
 * Crucial para mitigar ataques de fuerza bruta en el acceso.
 */
export const limitadorAuth = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: mensaje429('autenticación'),
});

/** 
 * Límite Global de seguridad: 200 peticiones por minuto por IP.
 * Límite general para proteger el servidor de sobrecargas accidentales o ataques menores.
 */
export const limitadorGlobal = rateLimit({
    windowMs: 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    handler: mensaje429(),
});
