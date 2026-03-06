/**
 * Middleware para restringir acciones a usuarios bloqueados por moderación.
 * Permite la lectura (GET) pero bloquea interacciones grabadas (POST, PUT, PATCH, DELETE).
 * Se aplica a rutas de creación de posts, likes, comentarios, seguidores, etc.
 */
export const restringirBloqueadoMod = (req, res, next) => {
    // Si el usuario no está autenticado (seguridad adicional), permitir pasar para que lo maneje 'proteger'
    if (!req.usuario) return next();

    // Comprobar si el usuario tiene la marca de 'bloqueadoMod' activa en su perfil
    if (req.usuario.bloqueadoMod) {
        // Se permite el acceso si el usuario es parte del staff (mod, admin o creador)
        // Esto es útil para que el staff pueda seguir operando aunque su cuenta tenga marcas
        const esStaff = req.usuario.rols && (
            req.usuario.rols.includes('mod') ||
            req.usuario.rols.includes('admin') ||
            req.usuario.rols.includes('creador')
        );

        // Si no es staff y está bloqueado, se deniega la petición con un 403 Forbidden
        if (!esStaff) {
            return res.status(403).json({
                mensaje: 'Estás bloqueado por moderación. No puedes realizar esta acción.',
                bloqueadoMod: true
            });
        }
    }

    // Si no está bloqueado o es staff, continuar a la lógica de la ruta
    next();
};
