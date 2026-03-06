/**
 * UTILIDADES DE PROCESAMIENTO DE IMAGEN
 */

/**
 * Genera un archivo (Blob) a partir de una región recortada de una imagen.
 * Utiliza un lienzo oculto (Canvas) para dibujar y extraer los píxeles deseados.
 * 
 * @param {string} imageSrc - URL o DataURL de la imagen original.
 * @param {Object} pixelCrop - Dimensiones y posición del recorte {x, y, width, height}.
 * @param {string} mimeType - Formato de salida (image/jpeg, image/png).
 * @returns {Promise<Blob>} La imagen recortada lista para subirse al servidor.
 */
export async function getCroppedImg(imageSrc, pixelCrop, mimeType = 'image/jpeg') {
    const image = await loadImage(imageSrc)
    const canvas = document.createElement('canvas')

    // Configurar el tamaño del lienzo al área de recorte
    canvas.width = pixelCrop.width
    canvas.height = pixelCrop.height
    const ctx = canvas.getContext('2d')

    // Acción de dibujo: fuente -> destino
    ctx.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        pixelCrop.width,
        pixelCrop.height
    )

    // Convertir el lienzo a un objeto Blob (archivo)
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) resolve(blob)
            else reject(new Error('Fallo crítico al generar el recorte de imagen'))
        }, mimeType, 0.92) // Calidad del 92% para JPEG
    })
}

/**
 * Carga una imagen de forma asíncrona mediante promesas.
 */
function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image()
        img.crossOrigin = 'anonymous' // Evitar problemas de CORS al manipular píxeles
        img.addEventListener('load', () => resolve(img))
        img.addEventListener('error', reject)
        img.src = src
    })
}
