import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * GESTIÓN DE ARCHIVOS FÍSICOS
 * Borra un archivo del disco de forma segura dada su URL de base de datos.
 * @param {string} url - Ruta relativa almacenada (ej: /publicaciones/X.jpg)
 */
export const borrarArchivo = (url) => {
    if (!url || typeof url !== 'string') return;

    try {
        // Normalización de rutas para compatibilidad entre Windows (\\) y Linux (/)
        const urlRelativa = url.startsWith('/') ? url.slice(1) : url;
        const urlNormalizada = urlRelativa.replace(/\//g, path.sep);

        // Los archivos se almacenan en el directorio public del frontend
        const baseDir = path.normalize(path.join(__dirname, '..', '..', 'frontend', 'public'));
        const rutaAbsoluta = path.join(baseDir, urlNormalizada);

        // Operación síncrona de borrado si el archivo existe
        if (fs.existsSync(rutaAbsoluta)) {
            fs.unlinkSync(rutaAbsoluta);
            console.log(`✅ Archivo eliminado: ${rutaAbsoluta}`);
        }
    } catch (error) {
        console.error(`❌ Error al borrar archivo (${url}):`, error.message);
    }
};
