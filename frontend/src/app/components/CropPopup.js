'use client'

import { useState, useCallback } from 'react'
import Cropper from 'react-easy-crop'
import { getCroppedImg } from '../../utils/cropUtils'
import { useLanguage } from '../../contexts/LanguageContext'

/**
 * ICONO DE CERRAR (X)
 */
function IconoCerrar({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
    )
}

/**
 * VENTANA EMERGENTE DE RECORTE (CropPopup)
 * Permite al usuario ajustar una imagen antes de subirla (zoom y posición).
 * Soporta recortes circulares (para avatares) o rectangulares.
 */
export default function CropPopup({ src, initialCrop, initialZoom, onAplicar, onCancelar, circular = false }) {
    const { t } = useLanguage()

    // Estados internos para manejar la posición y el zoom del cropper
    const [crop, setCrop] = useState(initialCrop || { x: 0, y: 0 })
    const [zoom, setZoom] = useState(initialZoom || 1)
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null)
    const [aplicando, setAplicando] = useState(false)

    /**
     * Se ejecuta cada vez que el usuario deja de mover la imagen.
     * Guarda las coordenadas exactas en píxeles para el recorte final.
     */
    const onCropComplete = useCallback((_, pixeles) => {
        setCroppedAreaPixels(pixeles)
    }, [])

    /**
     * Procesa el recorte final utilizando un canvas oculto y devuelve un Blob.
     */
    const handleAplicar = async () => {
        if (!croppedAreaPixels) return
        setAplicando(true)
        try {
            // Genera la imagen recortada real a partir de las coordenadas
            const blob = await getCroppedImg(src, croppedAreaPixels)
            onAplicar(blob, { crop, zoom }) // Devuelve el resultado al componente padre
        } catch (e) {
            console.error('Error al recortar:', e)
        } finally {
            setAplicando(false)
        }
    }

    return (
        <div
            className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.85)' }}
            role="dialog"
            aria-modal="true"
            aria-label={t('recortar_imagen')}
        >
            <div
                className="w-full max-w-lg rounded-2xl overflow-hidden"
                style={{ backgroundColor: 'var(--color-superficie)' }}
            >
                {/* CABECERA CON TÍTULO Y CIERRE */}
                <div
                    className="flex items-center justify-between px-5 py-4 border-b"
                    style={{ borderColor: 'var(--color-borde)' }}
                >
                    <h2 className="font-bold text-base m-0" style={{ color: 'var(--color-texto)' }}>
                        {t('recortar_imagen')}
                    </h2>
                    <button
                        onClick={onCancelar}
                        className="w-9 h-9 flex items-center justify-center rounded-full border-none cursor-pointer transition-colors"
                        style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto)' }}
                        aria-label={t('cancelar_recorte')}
                    >
                        <IconoCerrar className="w-4 h-4" />
                    </button>
                </div>

                {/* VISOR DEL RECORTE (Cropper) */}
                <div className="relative h-80 sm:h-96 w-full bg-black">
                    <Cropper
                        image={src}
                        crop={crop}
                        zoom={zoom}
                        aspect={1} // Relación de aspecto 1:1 (cuadrado)
                        cropShape={circular ? 'round' : 'rect'}
                        showGrid={!circular}
                        onCropChange={setCrop}
                        onZoomChange={setZoom}
                        onCropComplete={onCropComplete}
                    />
                </div>

                {/* CONTROLES DE ZOOM Y ACCIONES */}
                <div className="p-6">
                    <div className="mb-6">
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--color-texto)' }}>
                                {t('zoom_label')}
                            </label>
                            <span className="text-xs font-bold" style={{ color: 'var(--color-texto-secundario)' }}>
                                {Math.round(zoom * 100)}%
                            </span>
                        </div>
                        <input
                            type="range"
                            value={zoom}
                            min={1}
                            max={3}
                            step={0.1}
                            aria-label={t('control_zoom')}
                            onChange={(e) => setZoom(Number(e.target.value))}
                            className="w-full h-2 rounded-lg cursor-pointer accent-sorvired-500"
                            style={{ backgroundColor: 'var(--color-borde)' }}
                        />
                    </div>

                    <div className="flex gap-3">
                        <button
                            onClick={onCancelar}
                            className="flex-1 btn-accesible btn-neutro font-bold"
                            disabled={aplicando}
                        >
                            {t('cancelar')}
                        </button>
                        <button
                            onClick={handleAplicar}
                            disabled={aplicando}
                            className="flex-1 btn-accesible btn-primario font-bold shadow-lg"
                        >
                            {aplicando ? (
                                <div className="flex items-center justify-center gap-2">
                                    {/* Spinner de carga durante el procesamiento */}
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    <span>{t('aplicando')}</span>
                                </div>
                            ) : (
                                t('aplicar_recorte')
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
