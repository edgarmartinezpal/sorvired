'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useLanguage } from '../../contexts/LanguageContext'
import Avatar from './Avatar'
import { tiempoRelativo } from '../../utils/tiempoRelativo'

/**
 * ICONO DINÁMICO POR TIPO DE NOTIFICACIÓN
 * Muestra un emoji y color representativo según la acción recibida.
 */
function IconoTipo({ tipo }) {
    const estilos = {
        like: { emoji: '❤️', color: '#DC2626' },
        comentario: { emoji: '💬', color: '#1A56DB' },
        seguimiento: { emoji: '👤', color: '#059669' },
        compartir: { emoji: '🔁', color: '#D97706' },
        transcripcion: { emoji: '📝', color: '#7E3AF2' },
    }
    const { emoji } = estilos[tipo] || { emoji: '🔔', color: '#6B7280' }
    return <span className="text-base leading-none">{emoji}</span>
}

/**
 * GENERA EL TEXTO TRADUCIDO DE LA NOTIFICACIÓN
 * @param {string} tipo - El tipo de notificación.
 * @param {string} nombre - El nombre del usuario que originó la acción.
 * @param {function} t - Función de traducción.
 */
function textoNotificacion(tipo, nombre, t) {
    if (!t) return ''
    switch (tipo) {
        case 'like': return t('notif_like', { nombre })
        case 'comentario': return t('notif_comentario', { nombre })
        case 'seguimiento': return t('notif_seguimiento', { nombre })
        case 'compartir': return t('notif_compartir', { nombre })
        case 'transcripcion': return t('notif_transcripcion')
        default: return t('notif_default', { nombre })
    }
}

/**
 * DETERMINA LA URL DE DESTINO SEGÚN LA NOTIFICACIÓN
 * Redirige a la publicación, al perfil del usuario o a una sección específica.
 */
function urlNotificacion(notif) {
    switch (notif.tipo) {
        case 'like':
        case 'comentario':
        case 'compartir':
        case 'transcripcion':
            return notif.referencia ? `/publicacion/${notif.referencia}` : '#'
        case 'seguimiento':
            return notif.emisor?._id ? `/perfil/${notif.emisor._id}` : '#'
        default:
            return '#'
    }
}

/**
 * COMPONENTE DESPLEGABLE DE NOTIFICACIONES
 * Se muestra al hacer clic en la campana de la Navbar.
 * Carga las últimas notificaciones y las marca como leídas automáticamente.
 */
export default function NotificacionesDropdown({ onCerrar, onLeidaChange }) {
    const { t } = useLanguage()
    const [notificaciones, setNotificaciones] = useState([])
    const [total, setTotal] = useState(0)
    const [cargando, setCargando] = useState(true)
    const ref = useRef(null)

    // EFECTO: CARGA INICIAL Y MARCADO COMO LEÍDO
    useEffect(() => {
        async function cargar() {
            try {
                const token = localStorage.getItem('token') || sessionStorage.getItem('token')
                // 1. Obtener las notificaciones más recientes (límite 7)
                const res = await fetch('/api/notificaciones?limite=7&pagina=1', {
                    headers: { Authorization: `Bearer ${token}` },
                })
                const data = await res.json()
                setNotificaciones(data.notificaciones || [])
                setTotal(data.total || 0)

                // 2. Marcar automáticamente todas como leídas al abrir el panel
                await fetch('/api/notificaciones/leer-todas', {
                    method: 'PUT',
                    headers: { Authorization: `Bearer ${token}` },
                })

                // 3. Notificar al componente padre para que actualice el contador de la Navbar
                onLeidaChange && onLeidaChange(0)

                // Emitir evento global por si otros componentes necesitan enterarse
                window.dispatchEvent(new CustomEvent('notificacionesLeidas'))
            } catch (err) {
                console.error('Error cargando notificaciones:', err)
            } finally {
                setCargando(false)
            }
        }
        cargar()
    }, [])

    // CERRAR EL PANEL AL HACER CLIC FUERA DE ÉL
    useEffect(() => {
        function handler(e) {
            if (ref.current && !ref.current.contains(e.target)) onCerrar()
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [onCerrar])

    return (
        <div
            ref={ref}
            className="absolute right-0 mt-2 w-80 rounded-2xl border overflow-hidden shadow-2xl z-50"
            style={{
                backgroundColor: 'var(--color-superficie)',
                borderColor: 'var(--color-borde)',
                animation: 'toastBajar 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                top: '100%',
            }}
            role="dialog"
            aria-label={t('notificaciones')}
        >
            <style>{`
        @keyframes toastBajar {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

            {/* CABECERA DEL PANEL */}
            <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--color-borde)' }}>
                <h3 className="font-bold text-sm m-0" style={{ color: 'var(--color-texto)' }}>
                    🔔 {t('notificaciones')}
                </h3>
                {total > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto-secundario)' }}>
                        {total}
                    </span>
                )}
            </div>

            {/* CONTENIDO PRINCIPAL: LISTA O ESTADOS (CARGANDO/VACÍO) */}
            <div className="max-h-80 overflow-y-auto">
                {cargando ? (
                    /* Skeleton UI para estado de carga */
                    <div className="p-4 flex flex-col gap-3">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="flex items-center gap-3 animate-pulse">
                                <div className="w-9 h-9 rounded-full flex-shrink-0" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                                <div className="flex-1">
                                    <div className="h-3 w-full rounded mb-1" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                                    <div className="h-3 w-1/2 rounded" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : notificaciones.length === 0 ? (
                    /* Estado vacío */
                    <div className="p-8 text-center">
                        <p className="text-3xl mb-2">🔕</p>
                        <p className="text-sm m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                            {t('sin_notificaciones')}
                        </p>
                    </div>
                ) : (
                    /* Mapeo de notificaciones */
                    <ul className="list-none m-0 p-0">
                        {notificaciones.map(n => (
                            <li key={n._id}>
                                <Link
                                    href={urlNotificacion(n)}
                                    onClick={onCerrar}
                                    className="flex items-start gap-3 px-4 py-3 border-b last:border-b-0 transition-colors hover:opacity-80"
                                    style={{
                                        borderColor: 'var(--color-borde)',
                                        backgroundColor: n.leida ? 'transparent' : 'var(--color-fondo-secundario)',
                                        textDecoration: 'none',
                                        color: 'inherit',
                                    }}
                                >
                                    {/* AVATAR DEL EMISOR */}
                                    <div className="flex-shrink-0">
                                        <Avatar
                                            src={n.emisor?.avatar}
                                            alt={n.emisor?.nombre}
                                            className="w-9 h-9 rounded-full object-cover"
                                        />
                                    </div>

                                    {/* TEXTO Y TIEMPO TRANSCURRIDO */}
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm m-0 leading-snug" style={{ color: 'var(--color-texto)' }}>
                                            <IconoTipo tipo={n.tipo} />{' '}
                                            {textoNotificacion(n.tipo, n.emisor?.nombre || t('notif_unregistered'), t)}
                                        </p>
                                        <p className="text-xs mt-0.5 m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                                            {tiempoRelativo(n.createdAt, t)}
                                        </p>
                                    </div>

                                    {/* INDICADOR DE NOTIFICACIÓN NUEVA (Punto azul) */}
                                    {!n.leida && (
                                        <div className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5" style={{ backgroundColor: '#1A56DB' }} />
                                    )}
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* PIE DEL PANEL: ACCESO A TODAS LAS NOTIFICACIONES */}
            {total > 7 && (
                <div className="border-t" style={{ borderColor: 'var(--color-borde)' }}>
                    <Link
                        href="/notificaciones"
                        onClick={onCerrar}
                        className="block w-full text-center py-3 text-sm font-semibold transition-colors hover:opacity-80"
                        style={{ color: '#1A56DB' }}
                    >
                        {t('ver_todas_notificaciones_count', { num: total })}
                    </Link>
                </div>
            )}
        </div>
    )
}
