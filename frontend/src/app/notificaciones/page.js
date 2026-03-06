'use client'
import Avatar from '../components/Avatar'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useUser } from '../components/UserProvider'
import Link from 'next/link'
import { useLanguage } from '../../contexts/LanguageContext'
import { tiempoRelativo } from '../../utils/tiempoRelativo'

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

function urlNotificacion(notif) {
    switch (notif.tipo) {
        case 'like':
        case 'comentario':
        case 'compartir':
            return notif.referencia ? `/publicacion/${notif.referencia}` : '#'
        case 'seguimiento':
            return notif.emisor?._id ? `/perfil/${notif.emisor._id}` : '#'
        case 'transcripcion':
            return notif.referencia ? `/publicacion/${notif.referencia}` : '#'
        default:
            return '#'
    }
}

function iconoTipo(tipo) {
    switch (tipo) {
        case 'like': return '❤️'
        case 'comentario': return '💬'
        case 'seguimiento': return '👤'
        case 'compartir': return '🔁'
        case 'transcripcion': return '📝'
        default: return '🔔'
    }
}

// Eliminada tiempoRelativoLocal local

function EsqueletoNotificacion() {
    return (
        <div className="flex items-start gap-4 p-4 border-b animate-pulse" style={{ borderColor: 'var(--color-borde)' }}>
            <div className="w-11 h-11 rounded-full flex-shrink-0" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
            <div className="flex-1">
                <div className="h-4 w-4/5 rounded mb-2" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                <div className="h-3 w-1/3 rounded" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
            </div>
        </div>
    )
}

export default function NotificacionesPage() {
    const { t } = useLanguage()
    const { usuario } = useUser()
    const [notificaciones, setNotificaciones] = useState([])
    const [pagina, setPagina] = useState(1)
    const [totalPaginas, setTotalPaginas] = useState(1)
    const [total, setTotal] = useState(0)
    const [cargando, setCargando] = useState(true)
    const [cargandoMas, setCargandoMas] = useState(false)
    const [marcandoLeer, setMarcandoLeer] = useState(false)
    const LIMITE = 20

    const cargarNotificaciones = useCallback(async (pag = 1, acumular = false) => {
        try {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
            const res = await fetch(`/api/notificaciones?pagina=${pag}&limite=${LIMITE}`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            const data = await res.json()

            if (acumular) {
                setNotificaciones(prev => [...prev, ...(data.notificaciones || [])])
            } else {
                setNotificaciones(data.notificaciones || [])
            }
            setTotalPaginas(data.totalPaginas || 1)
            setTotal(data.total || 0)
        } catch (err) {
            console.error(err)
        }
    }, [])

    useEffect(() => {
        if (!usuario) return
        async function init() {
            setCargando(true)
            await cargarNotificaciones(1, false)
            // Marcar todas como leídas al entrar
            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
            await fetch('/api/notificaciones/leer-todas', {
                method: 'PUT',
                headers: { Authorization: `Bearer ${token}` },
            })
            setCargando(false)
        }
        init()
    }, [usuario])

    const cargarMas = async () => {
        if (cargandoMas || pagina >= totalPaginas) return
        setCargandoMas(true)
        const siguientePagina = pagina + 1
        await cargarNotificaciones(siguientePagina, true)
        setPagina(siguientePagina)
        setCargandoMas(false)
    }

    const marcarTodasLeidas = async () => {
        setMarcandoLeer(true)
        try {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
            await fetch('/api/notificaciones/leer-todas', {
                method: 'PUT',
                headers: { Authorization: `Bearer ${token}` },
            })
            setNotificaciones(prev => prev.map(n => ({ ...n, leida: true })))
        } catch (err) {
            console.error(err)
        } finally {
            setMarcandoLeer(false)
        }
    }

    const noLeidas = notificaciones.filter(n => !n.leida).length

    if (!usuario) {
        return (
            <div className="max-w-xl mx-auto px-4 py-12 text-center">
                <div className="card p-8">
                    <p className="text-5xl mb-4">🔒</p>
                    <p className="text-sm m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                        {t('inicia_sesion_notificaciones')}
                    </p>
                    <Link href="/login" className="btn-accesible btn-primario mt-4 inline-flex">
                        {t('iniciar_sesion')}
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-2xl mx-auto px-4 py-6">
            {/* Cabecera */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-accesible-2xl font-bold m-0" style={{ color: 'var(--color-texto)' }}>
                        🔔 {t('notificaciones')}
                    </h1>
                    {total > 0 && (
                        <p className="text-sm m-0 mt-1" style={{ color: 'var(--color-texto-secundario)' }}>
                            {t('notif_total', { num: total })}
                        </p>
                    )}
                </div>
                {noLeidas > 0 && (
                    <button
                        onClick={marcarTodasLeidas}
                        disabled={marcandoLeer}
                        className="btn-accesible btn-neutro text-sm disabled:opacity-50"
                        style={{ minHeight: '40px', padding: '8px 14px' }}
                    >
                        {marcandoLeer ? t('marcando') : `✓ ${t('marcar_todas_leidas')}`}
                    </button>
                )}
            </div>

            {/* Lista */}
            <div className="card overflow-hidden">
                {cargando ? (
                    <>
                        {[1, 2, 3, 4, 5].map(i => <EsqueletoNotificacion key={i} />)}
                    </>
                ) : notificaciones.length === 0 ? (
                    <div className="p-12 text-center">
                        <p className="text-5xl mb-4">🔕</p>
                        <h2 className="text-base font-semibold m-0 mb-2" style={{ color: 'var(--color-texto)' }}>
                            {t('sin_notificaciones')}
                        </h2>
                        <p className="text-sm m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                            {t('desc_sin_notificaciones')}
                        </p>
                    </div>
                ) : (
                    <ul className="list-none m-0 p-0">
                        {notificaciones.map((n, idx) => (
                            <li key={n._id}>
                                <Link
                                    href={urlNotificacion(n)}
                                    className="flex items-start gap-4 px-5 py-4 border-b last:border-b-0 transition-colors hover:opacity-80"
                                    style={{
                                        borderColor: 'var(--color-borde)',
                                        backgroundColor: n.leida ? 'transparent' : 'color-mix(in srgb, #1A56DB 8%, var(--color-superficie))',
                                        textDecoration: 'none',
                                        color: 'inherit',
                                    }}
                                >
                                    {/* Punto no leída */}
                                    <div className="flex-shrink-0 mt-1.5 w-2">
                                        {!n.leida && (
                                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#1A56DB' }} />
                                        )}
                                    </div>

                                    {/* Avatar */}
                                    <div
                                        className="flex-shrink-0"
                                        aria-label={t('ver_perfil_de', { nombre: n.emisor?.nombre || '...' })}
                                    >
                                        <div className="relative">
                                            <Avatar
                                                src={n.emisor?.avatar}
                                                alt={n.emisor?.nombre || 'Usuario'}
                                                className="w-11 h-11 rounded-full object-cover"
                                            />
                                            <span
                                                className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs border-2"
                                                style={{
                                                    backgroundColor: 'var(--color-superficie)',
                                                    borderColor: 'var(--color-superficie)',
                                                }}
                                            >
                                                {iconoTipo(n.tipo)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Contenido */}
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm m-0 leading-snug" style={{ color: 'var(--color-texto)' }}>
                                            {textoNotificacion(n.tipo, n.emisor?.nombre || 'Alguien', t)}
                                        </p>
                                        <p className="text-xs mt-1 m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                                            {tiempoRelativo(n.createdAt, t)}
                                        </p>
                                    </div>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Botón cargar más */}
            {!cargando && pagina < totalPaginas && (
                <div className="mt-6 text-center">
                    <button
                        onClick={cargarMas}
                        disabled={cargandoMas}
                        className="btn-accesible btn-neutro disabled:opacity-50"
                    >
                        {cargandoMas ? (
                            <span className="flex items-center gap-2">
                                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                {t('cargando')}
                            </span>
                        ) : (
                            t('cargar_mas_count', { num: total - notificaciones.length })
                        )}
                    </button>
                </div>
            )}
        </div>
    )
}
