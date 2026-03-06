import express from 'express';

const router = express.Router();

/**
 * @route GET /api/prueba
 * @desc RUTA DE DIAGNÓSTICO
 * Se utiliza para verificar rápidamente si el servidor backend está arriba
 * y si las peticiones de red llegan correctamente desde el frontend.
 * @access Público
 */
router.get('/prueba', (req, res) => {
  res.json({
    status: 'OK',
    mensaje: 'Conexión con la API de SorviRed establecida correctamente.'
  });
});

export default router;