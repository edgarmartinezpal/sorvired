'use client'

import Image from 'next/image'
import { useState, useEffect } from 'react'

/**
 * COMPONENTE AVATAR REUTILIZABLE
 * Muestra la foto de perfil del usuario con optimización de Next.js.
 * Si la imagen falla o no existe, muestra una silueta genérica mediante un SVG.
 * 
 * @param {string} src - URL de la imagen del avatar.
 * @param {string} alt - Texto descriptivo para accesibilidad.
 * @param {string} className - Clases de Tailwind o CSS para el contenedor.
 * @param {object} style - Estilos adicionales en línea.
 */
export default function Avatar({ src, alt = 'Avatar', className = '', style = {} }) {
    const [error, setError] = useState(false)

    // Si la imagen cambia (ej: el usuario sube una nueva), reseteamos el estado de error
    useEffect(() => {
        setError(false)
    }, [src])

    const hayAvatar = src && src.length > 0 && !error

    if (hayAvatar) {
        return (
            <div className={className} style={{ ...style, position: 'relative', overflow: 'hidden' }}>
                <Image
                    src={src}
                    alt={alt}
                    fill
                    className="object-cover"
                    onError={() => setError(true)} // Si la URL da 404, activamos el fallback
                />
            </div>
        )
    }

    // FALLBACK: Silueta SVG por defecto (persona genérica)
    // Se usa cuando no hay foto o la carga falló.
    return (
        <div
            className={className}
            style={{
                ...style,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'var(--color-fondo-secundario, #e5e7eb)',
                color: 'var(--color-texto-suave, #9ca3af)',
                flexShrink: 0,
                overflow: 'hidden',
            }}
            aria-label={alt}
            role="img"
        >
            <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                style={{ width: '60%', height: '60%' }}
                aria-hidden="true"
            >
                <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
            </svg>
        </div>
    )
}
