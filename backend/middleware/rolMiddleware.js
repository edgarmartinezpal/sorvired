/**
 * Middleware de verificación de roles para control de acceso (RBAC).
 * Jerarquía establecida: creador (3) > administrador (2) > moderador (1) > usuario común (0)
 * IMPORTANTE: Este middleware debe colocarse siempre DESPUÉS de 'proteger'.
 */

/**
 * Comprueba si un conjunto de roles contiene alguno de los roles permitidos.
 * @param {string[]} rols - Roles actuales del usuario.
 * @param {...string} rolesPermitidos - Lista de roles que dan acceso.
 * @returns {boolean} True si hay coincidencia.
 */
const tieneRol = (rols, ...rolesPermitidos) =>
    rols && rolesPermitidos.some(r => rols.includes(r));

/**
 * Determina el nivel numérico de autoridad según los roles poseídos.
 * @param {string[]} rols - Array de roles del usuario.
 * @returns {number} 3 (creador), 2 (admin), 1 (mod), 0 (usuario).
 */
export const nivelRol = (rols = []) => {
    if (rols.includes('creador')) return 3;
    if (rols.includes('admin')) return 2;
    if (rols.includes('mod')) return 1;
    return 0;
};

/**
 * Verifica que el usuario que realiza la acción sea superior en jerarquía al objetivo.
 * Previene que un moderador borre a un administrador, por ejemplo.
 * @param {object} req - Objeto de petición Express.
 * @param {object} res - Objeto de respuesta Express.
 * @param {string[]} objetivoRols - Roles del usuario sobre el que se actúa.
 * @returns {boolean} True si se ha bloqueado la acción por jerarquía (error enviado).
 */
export const verificarJerarquia = (req, res, objetivoRols) => {
    const nivelActor = nivelRol(req.usuario?.rols);
    const nivelObjetivo = nivelRol(objetivoRols);

    // Si el actor tiene un nivel igual o inferior al objetivo, se deniega la acción
    if (nivelActor <= nivelObjetivo) {
        res.status(403).json({
            mensaje: 'No tienes permiso para realizar esta acción sobre un usuario de igual o mayor rango.'
        });
        return true;
    }
    return false;
};

/**
 * Middleware: Exige nivel de moderador o superior.
 */
export const esMod = (req, res, next) => {
    if (!req.usuario || !tieneRol(req.usuario.rols, 'mod', 'admin', 'creador')) {
        return res.status(403).json({ mensaje: 'Acceso denegado: se requiere rol de moderador' });
    }
    next();
};

/**
 * Middleware: Exige nivel de administrador o superior.
 */
export const esAdmin = (req, res, next) => {
    if (!req.usuario || !tieneRol(req.usuario.rols, 'admin', 'creador')) {
        return res.status(403).json({ mensaje: 'Acceso denegado: se requiere rol de administrador' });
    }
    next();
};

/**
 * Middleware: Acción exclusiva para el dueño original/creador del sistema.
 */
export const esCreador = (req, res, next) => {
    if (!req.usuario || !tieneRol(req.usuario.rols, 'creador')) {
        return res.status(403).json({ mensaje: 'Acceso denegado: acción reservada para el creador' });
    }
    next();
};
