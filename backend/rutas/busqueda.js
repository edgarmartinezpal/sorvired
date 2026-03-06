import express from 'express';
import Usuario from '../bd/modelos/Usuario.js';
import Publicacion from '../bd/modelos/Publicacion.js';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

const router = express.Router();

/**
 * Middleware local para permitir búsquedas personalizadas si el usuario está logueado,
 * pero no bloquear la búsqueda si el usuario es un invitado.
 * Permite filtrar contenido basado en los bloqueos o el estatus del usuario.
 */
const authOpcional = async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.usuario = await Usuario.findById(decoded.id).select('-contrasena');
        } catch (error) {
            // En caso de token inválido, simplemente continuamos como invitado
        }
    }
    next();
};

/**
 * @route GET /api/busqueda?q=texto
 * @desc Busca usuarios y publicaciones que coincidan con el término 'q'.
 * @access Público (con personalización opcional por autenticación)
 */
router.get('/', authOpcional, async (req, res) => {
    try {
        const { q } = req.query;
        // Determinar si el usuario buscador tiene privilegios de moderación para ver contenido bloqueado
        const esMod = req.usuario?.rols && (
            req.usuario.rols.includes('mod') ||
            req.usuario.rols.includes('admin') ||
            req.usuario.rols.includes('creador')
        );

        // Caso: Búsqueda vacía. Devuelve sugerencias de usuarios (recomendados).
        if (!q || q.trim().length === 0) {
            // Filtrar usuarios bloqueados por moderación a menos que el buscador sea staff
            const queryFiltro = !esMod ? { bloqueadoMod: { $ne: true } } : {};

            const usuarios = await Usuario.find(queryFiltro)
                .select('nombre avatar bio')
                .sort({ createdAt: -1 })
                .limit(20);

            return res.json({ usuarios, publicaciones: [] });
        }

        // Crear una expresión regular insensible a mayúsculas para la búsqueda parcial
        const regex = new RegExp(q.trim(), 'i');

        // --- BÚSQUEDA DE USUARIOS ---
        const userQuery = { nombre: regex };
        if (!esMod) {
            // Invitados o usuarios comunes no ven perfiles bloqueados por mods
            userQuery.bloqueadoMod = { $ne: true };
        }

        const usuarios = await Usuario.find(userQuery)
            .select('nombre avatar bio')
            .limit(10);

        // --- BÚSQUEDA DE PUBLICACIONES ---
        let pubQuery = { texto: regex };
        if (!esMod) {
            // Ocultar publicaciones de autores que han sido silenciados/bloqueados por moderación
            const bloqueadosMod = await Usuario.find({ bloqueadoMod: true }).select('_id').lean();
            const idsBloqueadosMod = bloqueadosMod.map(u => u._id);
            if (idsBloqueadosMod.length > 0) {
                pubQuery.autor = { $nin: idsBloqueadosMod };
            }
        }

        const publicaciones = await Publicacion.find(pubQuery)
            .populate('autor', 'nombre avatar rols')
            .sort({ createdAt: -1 })
            .limit(10);

        res.json({ usuarios, publicaciones });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error en la búsqueda', error: error.message });
    }
});

export default router;
