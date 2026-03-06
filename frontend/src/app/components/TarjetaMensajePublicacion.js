'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useLanguage } from '../../contexts/LanguageContext'

/**
 * ICONO DE AURICULARES PARA AUDIO
 */
function IconoAudio({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 9a3 3 0 1 1 6 0v4.5m-6-4.5a3 3 0 0 0-3 3v1.5a.75.75 0 0 0 .75.75H9m0-5.25v5.25m6-5.25v4.5m0 0h2.25a.75.75 0 0 0 .75-.75V12a3 3 0 0 0-3-3m0 4.5v.75" />
        </svg>
    )
}

/**
 * ICONO DE CÁMARA PARA VIDEO
 */
function IconoVideo({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25z" />
        </svg>
    )
}

/**
 * COMPONENTE: TARJETA DE MENSAJE CON PUBLICACIÓN
 * Esta es una versión reducida de una publicación que aparece dentro del chat.
 * Se utiliza cuando un usuario comparte una publicación directamente en una conversación.
 * 
 * @param {Object} publicacion - Los datos de la publicación compartida.
 * @param {boolean} esMio - Si el mensaje fue enviado por el usuario actual (para ajustar el fondo).
 */
export default function TarjetaMensajePublicacion({ publicacion, esMio }) {
    const { t } = useLanguage()

    // Si no hay datos válidos, no renderizamos nada.
    if (!publicacion?._id) return null

    const archivo = publicacion.archivos?.[0]
    // Buscamos un texto para mostrar como título, o usamos un fallback.
    const titulo = publicacion.texto?.trim() || t('ver_transcripcion')
    const tituloCorto = titulo.length > 70 ? titulo.slice(0, 70) + '…' : titulo

    // Definimos el color de fondo según si el mensaje es burbuja propia o ajena.
    const bgCard = esMio ? 'rgba(0,0,0,0.15)' : 'rgba(0,0,0,0.05)'

    /**
     * RENDERIZA LA MINIATURA SEGÚN EL TIPO DE ARCHIVO
     * Prioriza imágenes, luego videos con un icono superpuesto, y audios con un icono genérico.
     */
    const contenidoMedia = () => {
        if (!archivo) {
            // Caso sin archivo adjunto: mostramos icono de audio por defecto (o similar).
            return (
                <div
                    className="w-14 h-14 flex-shrink-0 flex items-center justify-center rounded-lg"
                    style={{ backgroundColor: 'rgba(26,86,219,0.15)' }}
                >
                    <IconoAudio className="w-7 h-7" style={{ color: '#1A56DB' }} />
                </div>
            )
        }

        // Caso IMAGEN: Miniatura cargada con Next.js Image.
        if (archivo.tipo === 'imagen') {
            return (
                <Image
                    src={archivo.url}
                    alt=""
                    width={56}
                    height={56}
                    className="flex-shrink-0 rounded-lg object-cover"
                />
            )
        }

        // Caso VIDEO: Mostramos el video silenciado con un icono de play.
        if (archivo.tipo === 'video') {
            return (
                <div className="w-14 h-14 flex-shrink-0 rounded-lg relative overflow-hidden"
                    style={{ backgroundColor: '#000' }}>
                    <video
                        src={archivo.url}
                        className="w-full h-full object-cover opacity-80"
                        muted
                        preload="metadata"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <IconoVideo className="w-6 h-6 text-white" />
                    </div>
                </div>
            )
        }

        // Caso AUDIO explícito.
        if (archivo.tipo === 'audio') {
            return (
                <div
                    className="w-14 h-14 flex-shrink-0 flex items-center justify-center rounded-lg"
                    style={{ backgroundColor: 'rgba(26,86,219,0.15)' }}
                >
                    <IconoAudio className="w-7 h-7" style={{ color: '#1A56DB' }} />
                </div>
            )
        }

        return null
    }

    return (
        <Link
            href={`/publicacion/${publicacion._id}`}
            className="flex items-center gap-3 mt-1 rounded-xl p-2 transition-opacity hover:opacity-80"
            style={{
                backgroundColor: bgCard,
                textDecoration: 'none',
                color: 'inherit',
                maxWidth: '280px',
            }}
            aria-label={t('publicacion_de', { nombre: publicacion.autor?.nombre })}
        >
            {/* Parte visual (Miniatura) */}
            {contenidoMedia()}

            {/* Parte textual (Autor y fragmento de texto) */}
            <div className="flex-1 min-w-0">
                {publicacion.autor?.nombre && (
                    <p className="text-xs font-semibold m-0 truncate opacity-70">
                        {publicacion.autor.nombre}
                    </p>
                )}
                <p className="text-xs m-0 leading-snug line-clamp-2 opacity-90">
                    {tituloCorto}
                </p>
            </div>
        </Link>
    )
}
