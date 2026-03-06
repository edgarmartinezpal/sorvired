'use client'

import useSWR from 'swr'
import Image from 'next/image'
import Link from 'next/link'
import Avatar from '../../components/Avatar'
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useUser } from '../../components/UserProvider'
import { useSpamCooldown } from '../../../hooks/useSpamCooldown'
import TarjetaPublicacion from '../../components/TarjetaPublicacion'
import { useInfiniteScroll } from '../../../hooks/useInfiniteScroll'
import { tiempoRelativo } from '../../../utils/tiempoRelativo'
import { useLanguage } from '../../../contexts/LanguageContext'

const fetcher = async (url) => {
    const token = typeof window !== 'undefined' ? (localStorage.getItem('token') || sessionStorage.getItem('token')) : null
    const headers = token ? { Authorization: `Bearer ${token}` } : {}
    const res = await fetch(url, { headers })
    if (!res.ok) throw new Error('Error')
    return res.json()
}

function IconoSeguir({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
        </svg>
    )
}

function IconoDejarSeguir({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M22 10.5h-6m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
        </svg>
    )
}

function IconoEditar({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
        </svg>
    )
}

function IconoCalendario({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
    )
}

function InsigniaMod() {
    const { t } = useLanguage()
    return (
        <span
            title={t('rol_mod')}
            className="inline-flex items-center justify-center w-6 h-6 rounded-full text-white text-xs font-bold cursor-default select-none"
            style={{ backgroundColor: '#1A56DB', boxShadow: '0 0 8px #1A56DB80' }}
            aria-label={t('rol_mod')}
        >
            🛡️
        </span>
    )
}

function InsigniaAdmin() {
    const { t } = useLanguage()
    return (
        <span
            title={t('rol_admin')}
            className="inline-flex items-center justify-center w-6 h-6 rounded-full text-white text-xs font-bold cursor-default select-none"
            style={{ backgroundColor: '#D97706', boxShadow: '0 0 8px #D9770680' }}
            aria-label={t('rol_admin')}
        >
            ⭐
        </span>
    )
}

function InsigniaCreador() {
    const { t } = useLanguage()
    return (
        <span
            title={t('rol_creador')}
            className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold cursor-default select-none"
            style={{ backgroundColor: 'var(--color-superficie)', border: '2px solid #9333EA', color: '#9333EA', boxShadow: '0 0 8px #9333EA80' }}
            aria-label={t('rol_creador')}
        >
            👑
        </span>
    )
}

export default function PaginaPerfil() {
    const params = useParams()
    const router = useRouter()
    const { usuario: miUsuario } = useUser()
    const userId = params.id

    // Perfil con SWR
    const { data: profileData, isLoading: cargandoPerfil, mutate: mutatePerfil } = useSWR(
        userId ? `/api/perfil/${userId}` : null,
        fetcher
    )
    const perfil = profileData

    // Estado siguiendo con SWR
    const { data: dataSiguiendo, mutate: mutateSiguiendo } = useSWR(
        miUsuario && userId && miUsuario._id !== userId ? `/api/usuarios/${userId}/siguiendo` : null,
        fetcher
    )
    const siguiendo = !!dataSiguiendo?.siguiendo

    // Estado bloqueado con SWR
    const { data: dataBloqueado, mutate: mutateBloqueado } = useSWR(
        miUsuario && userId && miUsuario._id !== userId ? `/api/bloqueo/${userId}/estado` : null,
        fetcher
    )
    const bloqueado = !!dataBloqueado?.bloqueado

    const [publicaciones, setPublicaciones] = useState([])
    const [pagina, setPagina] = useState(1)
    const [hayMas, setHayMas] = useState(true)
    const [cargandoPubs, setCargandoPubs] = useState(true)
    const [accionSiguiendo, setAccionSiguiendo] = useState(false)
    const [accionBloqueo, setAccionBloqueo] = useState(false)
    const [error, setError] = useState(null)
    const { bloqueado: bloqueadoSpam, segundos: cooldownSpam, verificarRespuesta } = useSpamCooldown(60)

    // Mod / admin state
    const [mostrarEditarPerfilMod, setMostrarEditarPerfilMod] = useState(false)
    const [accionModBloqueo, setAccionModBloqueo] = useState(false)
    const [accionEliminarCuenta, setAccionEliminarCuenta] = useState(false)
    const [confirmarEliminar, setConfirmarEliminar] = useState(false)
    const [confirmarModBloqueo, setConfirmarModBloqueo] = useState(false)

    const { t, idioma } = useLanguage()
    const esPropio = miUsuario && perfil && miUsuario._id === perfil._id
    const esBloqueadoModYo = miUsuario && miUsuario.bloqueadoMod && !(miUsuario.rols?.includes('mod') || miUsuario.rols?.includes('admin') || miUsuario.rols?.includes('creador'))
    const esMod = miUsuario && (miUsuario.rols?.includes('mod') || miUsuario.rols?.includes('admin') || miUsuario.rols?.includes('creador'))
    const esAdmin = miUsuario && (miUsuario.rols?.includes('admin') || miUsuario.rols?.includes('creador'))
    const esCreadorLocal = miUsuario && miUsuario.rols?.includes('creador')
    const [accionRol, setAccionRol] = useState(false)
    const [modErrorMsg, setModErrorMsg] = useState(null) // Error in-app para acciones de moderación

    // Cargar publicaciones
    const cargarPubs = useCallback(async (paginaActual = 1, reset = false) => {
        try {
            const token = typeof window !== 'undefined' ? (localStorage.getItem('token') || sessionStorage.getItem('token')) : null
            const headers = token ? { Authorization: `Bearer ${token}` } : {}
            const res = await fetch(`/api/perfil/${params.id}/publicaciones?pagina=${paginaActual}&limite=10`, { headers })
            const data = await res.json()

            if (reset) {
                setPublicaciones(data.publicaciones || [])
            } else {
                setPublicaciones(prev => {
                    const idsExistentes = new Set(prev.map(p => p._id))
                    const nuevasSinDuplicados = (data.publicaciones || []).filter(p => !idsExistentes.has(p._id))
                    return [...prev, ...nuevasSinDuplicados]
                })
            }

            setHayMas(paginaActual < (data.totalPaginas || 1))
            setPagina(paginaActual)
        } catch (err) {
            console.error('Error al cargar publicaciones:', err)
        } finally {
            setCargandoPubs(false)
        }
    }, [params.id])

    useEffect(() => {
        if (params.id) {
            setCargandoPubs(true)
            cargarPubs(1, true)
        }
    }, [params.id, cargarPubs])

    const cargarMasPubs = useCallback(async () => {
        await cargarPubs(pagina + 1)
    }, [pagina, cargarPubs])

    const { ultimoElementoRef, cargando: cargandoMasPubs } = useInfiniteScroll(cargarMasPubs, hayMas)

    // Seguir / Dejar de seguir
    const toggleSeguir = async () => {
        if (!miUsuario || accionSiguiendo || bloqueadoSpam) return
        setAccionSiguiendo(true)

        try {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
            const metodo = siguiendo ? 'DELETE' : 'POST'
            const res = await fetch(`/api/seguimiento/${perfil._id}/seguir`, {
                method: metodo,
                headers: { 'Authorization': `Bearer ${token}` }
            })

            if (verificarRespuesta(res)) {
                setError(t('espera_minutos', { min: 10 }))
                return
            }

            if (res.ok) {
                mutateSiguiendo()
                mutatePerfil()
            }
        } catch (err) {
            console.error('Error al seguir/dejar de seguir:', err)
        } finally {
            setAccionSiguiendo(false)
        }
    }

    const irAMensajes = () => {
        if (!miUsuario) return
        router.push(`/mensajes?userId=${perfil._id}`)
    }

    const irAChatsDeUsuario = () => {
        router.push(`/admin/chats/${perfil._id}`)
    }

    const toggleModBloquear = async () => {
        if (!miUsuario || accionModBloqueo) return
        setAccionModBloqueo(true)
        try {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
            const estaBloquado = perfil.bloqueadoMod
            const metodo = estaBloquado ? 'DELETE' : 'POST'
            const res = await fetch(`/api/mod/usuarios/${perfil._id}/bloquear`, {
                method: metodo,
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (res.ok) {
                mutatePerfil()
            } else {
                const data = await res.json()
                setModErrorMsg(data.mensaje || t('error_bloquear_cuenta'))
            }
        } catch (err) {
            console.error('Error al bloquear cuenta por moderación:', err)
            setModErrorMsg('Error de conexión al bloquear la cuenta')
        } finally {
            setAccionModBloqueo(false)
        }
    }

    const eliminarCuenta = async () => {
        if (!miUsuario || accionEliminarCuenta) return
        setAccionEliminarCuenta(true)
        try {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
            const res = await fetch(`/api/admin/usuarios/${perfil._id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (res.ok) {
                router.push('/')
            } else {
                const data = await res.json()
                setModErrorMsg(data.mensaje || t('error_eliminar_cuenta_admin'))
            }
        } catch (err) {
            console.error('Error al eliminar cuenta:', err)
            setModErrorMsg(t('error_eliminar_cuenta_admin'))
        } finally {
            setAccionEliminarCuenta(false)
            setConfirmarEliminar(false)
        }
    }

    const toggleBloquear = async () => {
        if (!miUsuario || accionBloqueo) return
        setAccionBloqueo(true)
        try {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
            const metodo = bloqueado ? 'DELETE' : 'POST'
            const res = await fetch(`/api/bloqueo/${perfil._id}`, {
                method: metodo,
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (verificarRespuesta(res)) {
                setError(t('espera_minutos', { min: 10 }))
                return
            }
            if (res.ok) {
                mutateBloqueado()
                mutateSiguiendo()
            }
        } catch (err) {
            console.error('Error al bloquear/desbloquear:', err)
        } finally {
            setAccionBloqueo(false)
        }
    }

    // Cargando
    if (cargandoPerfil) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-8">
                <div className="card p-8 animate-pulse">
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                        <div className="w-24 h-24 rounded-full" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                        <div className="flex-1 w-full">
                            <div className="h-6 w-48 rounded mb-3" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                            <div className="h-4 w-64 rounded mb-4" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                            <div className="flex gap-8">
                                {[1, 2, 3].map(i => (
                                    <div key={i} className="h-4 w-16 rounded" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // Error
    if (error) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-12 text-center">
                <div className="card p-8">
                    <p className="text-5xl mb-4">😕</p>
                    <h1 className="text-accesible-xl font-bold mb-2 m-0" style={{ color: 'var(--color-texto)' }}>
                        {t('usuario_no_encontrado')}
                    </h1>
                    <p className="text-sm mb-6 m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                        {error}
                    </p>
                    <Link href="/" className="btn-accesible btn-primario">{t('volver_inicio')}</Link>
                </div>
            </div>
        )
    }

    if (!perfil) return null

    const fechaRegistro = perfil.createdAt
        ? new Date(perfil.createdAt).toLocaleDateString(idioma === 'en' ? 'en-US' : idioma === 'zh' ? 'zh-CN' : idioma === 'ja' ? 'ja-JP' : idioma === 'ru' ? 'ru-RU' : 'es-ES', { month: 'long', year: 'numeric' })
        : null

    return (
        <div className="max-w-3xl mx-auto px-4 py-6">
            {bloqueadoSpam && (
                <div className="sticky top-0 z-50 mx-auto mb-4 w-fit animate-bounce rounded-full bg-red-600 px-4 py-1.5 text-xs font-bold text-white shadow-lg">
                    ⚠️ {t('no_spam', { segundos: cooldownSpam })}
                </div>
            )}

            {/* Popup de error de moderación (en vez de alert del navegador) */}
            {modErrorMsg && (
                <div
                    className="fixed top-6 left-1/2 z-[1200] animate-scale-in"
                    style={{ transform: 'translateX(-50%)', minWidth: '300px', maxWidth: '90vw' }}
                    role="alert"
                >
                    <div
                        className="flex items-start gap-3 rounded-2xl px-5 py-4 shadow-2xl border"
                        style={{
                            backgroundColor: 'var(--color-superficie)',
                            borderColor: '#DC262640',
                            boxShadow: '0 8px 32px rgba(220,38,38,0.18)'
                        }}
                    >
                        <span className="text-xl flex-shrink-0">🚫</span>
                        <p className="text-sm font-medium m-0 flex-1" style={{ color: '#DC2626' }}>
                            {modErrorMsg}
                        </p>
                        <button
                            onClick={() => setModErrorMsg(null)}
                            className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center border-none cursor-pointer text-xs font-bold ml-1"
                            style={{ backgroundColor: '#DC262620', color: '#DC2626' }}
                            aria-label={t('cerrar')}
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}

            {/* Card del perfil */}
            <div className="card p-8 mb-6">
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                        <Avatar
                            src={perfil.avatar}
                            alt={`Avatar de ${perfil.nombre}`}
                            className="w-24 h-24 rounded-full object-cover border-4"
                            style={{ borderColor: '#1A56DB' }}
                        />
                        {esPropio && !esBloqueadoModYo && (
                            <Link
                                href="/dashboard"
                                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center border-2"
                                style={{ backgroundColor: '#D97706', borderColor: 'var(--color-superficie)' }}
                                aria-label={t('editar_perfil')}
                            >
                                <IconoEditar className="w-4 h-4 text-white" />
                            </Link>
                        )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 text-center sm:text-left">
                        <h1 className="text-accesible-2xl font-bold m-0 mb-1 flex items-center gap-2 flex-wrap" style={{ color: 'var(--color-texto)' }}>
                            {perfil.nombre}
                            {perfil.rols?.includes('creador') && <InsigniaCreador />}
                            {!perfil.rols?.includes('creador') && perfil.rols?.includes('admin') && <InsigniaAdmin />}
                            {!perfil.rols?.includes('creador') && !perfil.rols?.includes('admin') && perfil.rols?.includes('mod') && <InsigniaMod />}
                        </h1>

                        {perfil.bloqueadoMod && (
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-2" style={{ backgroundColor: '#7F1D1D20', color: '#EF4444' }}>
                                🚫 {t('cuenta_bloqueada_mod')}
                            </div>
                        )}

                        {perfil.bio && (
                            <p className="text-sm m-0 mb-3" style={{ color: 'var(--color-texto-secundario)' }}>
                                {perfil.bio}
                            </p>
                        )}

                        {fechaRegistro && (
                            <p className="flex items-center gap-1.5 text-xs m-0 mb-4 justify-center sm:justify-start" style={{ color: 'var(--color-texto-secundario)' }}>
                                <IconoCalendario className="w-4 h-4" />
                                {t('se_unio_en', { fecha: fechaRegistro })}
                            </p>
                        )}

                        {/* Stats */}
                        <div className="flex items-center gap-6 justify-center sm:justify-start mb-4">
                            <div className="text-center">
                                <p className="text-accesible-lg font-bold m-0" style={{ color: 'var(--color-texto)' }}>
                                    {perfil.totalPublicaciones}
                                </p>
                                <p className="text-xs m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                                    {t('publicaciones')}
                                </p>
                            </div>
                            <div className="w-px h-8" style={{ backgroundColor: 'var(--color-borde)' }} />
                            <div className="text-center">
                                <p className="text-accesible-lg font-bold m-0" style={{ color: '#059669' }}>
                                    {perfil.totalSeguidores}
                                </p>
                                <p className="text-xs m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                                    {t('seguidores')}
                                </p>
                            </div>
                            <div className="w-px h-8" style={{ backgroundColor: 'var(--color-borde)' }} />
                            <div className="text-center">
                                <p className="text-accesible-lg font-bold m-0" style={{ color: '#1A56DB' }}>
                                    {perfil.totalSeguidos}
                                </p>
                                <p className="text-xs m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                                    {t('siguiendo')}
                                </p>
                            </div>
                        </div>

                        {/* Botones de acción para usuarios normales */}
                        {miUsuario && !esPropio && (
                            <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                                {!bloqueado && !perfil.bloqueadoMod && !esBloqueadoModYo && (
                                    <>
                                        <button
                                            onClick={toggleSeguir}
                                            disabled={accionSiguiendo}
                                            className={`btn-accesible ${siguiendo ? 'btn-peligro' : 'btn-exito'} disabled:opacity-50`}
                                            aria-label={siguiendo ? t('dejar_de_seguir_a', { nombre: perfil.nombre }) : t('seguir_a', { nombre: perfil.nombre })}
                                        >
                                            {accionSiguiendo ? (
                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            ) : siguiendo ? (
                                                <>
                                                    <IconoDejarSeguir className="w-5 h-5" />
                                                    {t('dejar_de_seguir')}
                                                </>
                                            ) : (
                                                <>
                                                    <IconoSeguir className="w-5 h-5" />
                                                    {t('seguir')}
                                                </>
                                            )}
                                        </button>
                                        <button
                                            onClick={irAMensajes}
                                            className="btn-accesible btn-primario"
                                            aria-label={t('enviar_mensaje_a', { nombre: perfil.nombre })}
                                        >
                                            {t('mensaje')}
                                        </button>
                                    </>
                                )}
                                <button
                                    onClick={toggleBloquear}
                                    disabled={accionBloqueo || esBloqueadoModYo}
                                    className="btn-accesible disabled:opacity-50 px-4 py-2 rounded-xl font-medium text-sm border transition-colors cursor-pointer"
                                    style={{
                                        backgroundColor: bloqueado ? 'var(--color-fondo-secundario)' : 'transparent',
                                        color: bloqueado ? 'var(--color-texto)' : '#DC2626',
                                        borderColor: bloqueado ? 'var(--color-borde)' : '#DC2626',
                                    }}
                                    aria-label={bloqueado ? t('desbloquear_a', { nombre: perfil.nombre }) : t('bloquear_a', { nombre: perfil.nombre })}
                                >
                                    {accionBloqueo ? (
                                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        (bloqueado ? '✓ ' : '🚫 ') + (bloqueado ? t('bloqueado') : t('bloquear'))
                                    )}
                                </button>
                            </div>
                        )}

                        {/* Botones de moderación / administración */}
                        {esMod && !esPropio && (
                            <div className="flex flex-wrap gap-2 justify-center sm:justify-start mt-3 pt-3 border-t" style={{ borderColor: 'var(--color-borde)' }}>
                                <span className="w-full text-[10px] font-bold uppercase tracking-wider opacity-50" style={{ color: 'var(--color-texto-secundario)' }}>
                                    {esCreadorLocal ? `👑 ${t('rol_creador')}` : esAdmin ? `⭐ ${t('rol_admin')}` : `🛡️ ${t('rol_mod')}`}
                                </span>

                                {(() => {
                                    const nivelRolLocal = (rols = []) => {
                                        if (rols.includes('creador')) return 3
                                        if (rols.includes('admin')) return 2
                                        if (rols.includes('mod')) return 1
                                        return 0
                                    }
                                    const nivelYo = nivelRolLocal(miUsuario?.rols || [])
                                    const nivelObjetivo = nivelRolLocal(perfil.rols || [])
                                    const superaJerarquia = nivelYo > nivelObjetivo

                                    if (!superaJerarquia) return null

                                    return (
                                        <>
                                            <button
                                                onClick={() => setMostrarEditarPerfilMod(true)}
                                                className="btn-accesible px-3 py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors"
                                                style={{ backgroundColor: '#1A56DB20', color: '#1A56DB', borderColor: '#1A56DB50' }}
                                            >
                                                ✏️ {t('editar_perfil')}
                                            </button>
                                            <button
                                                onClick={() => setConfirmarModBloqueo(true)}
                                                disabled={accionModBloqueo}
                                                className="btn-accesible px-3 py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors disabled:opacity-50"
                                                style={{
                                                    backgroundColor: perfil.bloqueadoMod ? '#05966920' : '#DC262620',
                                                    color: perfil.bloqueadoMod ? '#059669' : '#DC2626',
                                                    borderColor: perfil.bloqueadoMod ? '#05966950' : '#DC262650',
                                                }}
                                            >
                                                {perfil.bloqueadoMod ? `✓ ${t('desbloquear_cuenta')}` : `🔒 ${t('bloquear_cuenta')}`}
                                            </button>

                                            {/* Sus chats y Eliminar cuenta (solo si se supera en jerarquía) */}
                                            {esAdmin && (
                                                <>
                                                    <button
                                                        onClick={irAChatsDeUsuario}
                                                        className="btn-accesible px-3 py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors"
                                                        style={{ backgroundColor: '#7C3AED20', color: '#7C3AED', borderColor: '#7C3AED50' }}
                                                    >
                                                        💬 {t('sus_chats')}
                                                    </button>
                                                    <button
                                                        onClick={() => setConfirmarEliminar(true)}
                                                        className="btn-accesible px-3 py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors"
                                                        style={{ backgroundColor: '#DC262610', color: '#DC2626', borderColor: '#DC2626' }}
                                                    >
                                                        🗑️ {t('eliminar_cuenta_admin')}
                                                    </button>
                                                </>
                                            )}
                                        </>
                                    )
                                })()}

                                {/* Establecer/quitar mod — visible para admin y creador, solo en perfiles que no sean admin/creador */}
                                {esAdmin && !perfil.rols?.includes('admin') && !perfil.rols?.includes('creador') && (
                                    <button
                                        onClick={async () => {
                                            if (accionRol) return
                                            setAccionRol(true)
                                            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
                                            const esModerador = perfil.rols?.includes('mod')
                                            try {
                                                const res = await fetch(`/api/admin/usuarios/${perfil._id}/rol`, {
                                                    method: 'PUT',
                                                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                                    body: JSON.stringify({ rol: 'mod', accion: esModerador ? 'quitar' : 'agregar' }),
                                                })
                                                if (res.ok) {
                                                    const data = await res.json()
                                                    mutatePerfil()
                                                }
                                            } catch (err) {
                                                console.error('Error al cambiar rol mod:', err)
                                            } finally {
                                                setAccionRol(false)
                                            }
                                        }}
                                        disabled={accionRol}
                                        className="btn-accesible px-3 py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors disabled:opacity-50"
                                        style={{
                                            backgroundColor: perfil.rols?.includes('mod') ? '#05966920' : '#1A56DB20',
                                            color: perfil.rols?.includes('mod') ? '#059669' : '#1A56DB',
                                            borderColor: perfil.rols?.includes('mod') ? '#05966950' : '#1A56DB50',
                                        }}
                                    >
                                        {accionRol ? '...' : perfil.rols?.includes('mod') ? `🛡️ ${t('quitar_moderador')}` : `🛡️ ${t('hacer_moderador')}`}
                                    </button>
                                )}

                                {/* Establecer/quitar admin — solo creador, no sobre otros creadores */}
                                {esCreadorLocal && !perfil.rols?.includes('creador') && (
                                    <button
                                        onClick={async () => {
                                            if (accionRol) return
                                            setAccionRol(true)
                                            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
                                            const esAdminObjetivo = perfil.rols?.includes('admin')
                                            try {
                                                const res = await fetch(`/api/admin/usuarios/${perfil._id}/rol-admin`, {
                                                    method: 'PUT',
                                                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                                    body: JSON.stringify({ accion: esAdminObjetivo ? 'quitar' : 'agregar' }),
                                                })
                                                if (res.ok) {
                                                    const data = await res.json()
                                                    mutatePerfil()
                                                }
                                            } catch (err) {
                                                console.error('Error al cambiar rol admin:', err)
                                            } finally {
                                                setAccionRol(false)
                                            }
                                        }}
                                        disabled={accionRol}
                                        className="btn-accesible px-3 py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors disabled:opacity-50"
                                        style={{
                                            backgroundColor: perfil.rols?.includes('admin') ? '#D9770620' : '#9333EA20',
                                            color: perfil.rols?.includes('admin') ? '#D97706' : '#9333EA',
                                            borderColor: perfil.rols?.includes('admin') ? '#D9770650' : '#9333EA50',
                                        }}
                                    >
                                        {accionRol ? '...' : perfil.rols?.includes('admin') ? `⭐ ${t('quitar_admin')}` : `⭐ ${t('hacer_admin')}`}
                                    </button>
                                )}

                            </div>
                        )}

                        {esPropio && !esBloqueadoModYo && (
                            <Link href="/dashboard" className="btn-accesible btn-advertencia">
                                <IconoEditar className="w-5 h-5" />
                                {t('editar_perfil')}
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal editar perfil (moderador) */}
            {mostrarEditarPerfilMod && perfil && (
                <ModalEditarPerfilMod
                    perfil={perfil}
                    onCerrar={() => setMostrarEditarPerfilMod(false)}
                    onActualizado={(perfilActualizado) => {
                        mutatePerfil()
                        setMostrarEditarPerfilMod(false)
                    }}
                />
            )}

            {/* Modal confirmar bloquear/desbloquear cuenta (mod) */}
            {confirmarModBloqueo && (
                <div
                    className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
                    style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="w-full max-w-sm rounded-2xl p-6 shadow-2xl" style={{ backgroundColor: 'var(--color-superficie)' }}>
                        <p className="text-2xl text-center mb-2">{perfil.bloqueadoMod ? '🔓' : '🔒'}</p>
                        <h2 className="font-bold text-lg text-center mb-2" style={{ color: 'var(--color-texto)' }}>
                            {perfil.bloqueadoMod ? t('confirmar_desbloqueo_titulo') : t('confirmar_bloqueo_titulo')}
                        </h2>
                        <p className="text-sm text-center mb-6" style={{ color: 'var(--color-texto-secundario)' }}>
                            {perfil.bloqueadoMod
                                ? t('confirmar_desbloqueo_mensaje', { nombre: perfil.nombre })
                                : t('confirmar_bloqueo_mensaje', { nombre: perfil.nombre })
                            }
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setConfirmarModBloqueo(false)}
                                className="flex-1 px-4 py-2 rounded-xl font-medium text-sm border cursor-pointer transition-colors"
                                style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                            >
                                {t('cancelar')}
                            </button>
                            <button
                                onClick={() => { setConfirmarModBloqueo(false); toggleModBloquear() }}
                                disabled={accionModBloqueo}
                                className="flex-1 px-4 py-2 rounded-xl font-medium text-sm cursor-pointer border-none text-white transition-colors disabled:opacity-50"
                                style={{ backgroundColor: perfil.bloqueadoMod ? '#059669' : '#DC2626' }}
                            >
                                {perfil.bloqueadoMod ? t('si_desbloquear') : t('si_bloquear')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal confirmar eliminar cuenta */}
            {confirmarEliminar && (
                <div
                    className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
                    style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="w-full max-w-sm rounded-2xl p-6 shadow-2xl" style={{ backgroundColor: 'var(--color-superficie)' }}>
                        <p className="text-2xl text-center mb-2">⚠️</p>
                        <h2 className="font-bold text-lg text-center mb-2" style={{ color: 'var(--color-texto)' }}>{t('confirmar_eliminacion_titulo')}</h2>
                        <p className="text-sm text-center mb-6" style={{ color: 'var(--color-texto-secundario)' }}>
                            {t('confirmar_eliminar_mensaje_admin')}
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setConfirmarEliminar(false)}
                                className="flex-1 px-4 py-2 rounded-xl font-medium text-sm border cursor-pointer transition-colors"
                                style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                            >
                                {t('cancelar')}
                            </button>
                            <button
                                onClick={eliminarCuenta}
                                disabled={accionEliminarCuenta}
                                className="flex-1 px-4 py-2 rounded-xl font-medium text-sm cursor-pointer border-none text-white transition-colors disabled:opacity-50"
                                style={{ backgroundColor: '#DC2626' }}
                            >
                                {accionEliminarCuenta ? t('enviando') : t('si_eliminar_simple')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Publicaciones del usuario */}
            <h2 className="text-accesible-lg font-bold mb-4 m-0" style={{ color: 'var(--color-texto)' }}>
                {t('publicaciones')}
            </h2>

            {cargandoPubs && (
                <div className="flex flex-col gap-4">
                    {[1, 2].map(i => (
                        <div key={i} className="card p-4 animate-pulse">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-12 h-12 rounded-full" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                                <div className="flex-1">
                                    <div className="h-4 w-32 rounded mb-2" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                                    <div className="h-3 w-20 rounded" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                                </div>
                            </div>
                            <div className="h-4 w-full rounded mb-2" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                            <div className="h-4 w-3/4 rounded" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                        </div>
                    ))}
                </div>
            )}

            {!cargandoPubs && publicaciones.length === 0 && (
                <div className="card p-8 text-center">
                    <p className="text-5xl mb-4">📝</p>
                    <p className="text-sm m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                        {esPropio
                            ? t('sin_publicaciones_propio')
                            : t('sin_publicaciones_otro', { nombre: perfil.nombre })}
                    </p>
                    {esPropio && (
                        <Link href="/publicar" className="btn-accesible btn-exito mt-4 inline-flex">
                            {t('crear_publicacion')}
                        </Link>
                    )}
                </div>
            )}

            {!cargandoPubs && publicaciones.map((pub, index) => (
                <div
                    key={pub._id}
                    ref={index === publicaciones.length - 1 ? ultimoElementoRef : null}
                >
                    <TarjetaPublicacion publicacion={pub} onActualizar={() => cargarPubs(1, true)} />
                </div>
            ))}

            {cargandoMasPubs && (
                <div className="flex items-center justify-center py-8">
                    <div className="w-8 h-8 border-3 border-sorvired-500 border-t-transparent rounded-full animate-spin" />
                    <span className="ml-3 text-sm" style={{ color: 'var(--color-texto-secundario)' }}>
                        {t('cargando_mas')}
                    </span>
                </div>
            )}

            {!hayMas && publicaciones.length > 0 && (
                <div className="text-center py-8">
                    <p className="text-sm" style={{ color: 'var(--color-texto-secundario)' }}>
                        {t('visto_todo', { nombre: perfil.nombre })}
                    </p>
                </div>
            )}
        </div>
    )
}

function ModalEditarPerfilMod({ perfil, onCerrar, onActualizado }) {
    const { t } = useLanguage()
    const [nombre, setNombre] = useState(perfil.nombre || '')
    const [bio, setBio] = useState(perfil.bio || '')
    const [avatarFile, setAvatarFile] = useState(null)
    const [previewAvatar, setPreviewAvatar] = useState(perfil.avatar || null)
    const [guardando, setGuardando] = useState(false)
    const [error, setError] = useState(null)

    const manejarAvatar = (e) => {
        const file = e.target.files[0]
        if (!file) return
        setAvatarFile(file)
        const url = URL.createObjectURL(file)
        setPreviewAvatar(url)
    }

    const guardar = async (e) => {
        e.preventDefault()
        if (!nombre.trim()) {
            setError(t('nombre_vacio'))
            return
        }
        setGuardando(true)
        setError(null)
        try {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
            const formData = new FormData()
            formData.append('nombre', nombre)
            formData.append('bio', bio)
            if (avatarFile) formData.append('avatar', avatarFile)

            const res = await fetch(`/api/mod/usuarios/${perfil._id}/perfil`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData,
            })
            const data = await res.json()
            if (!res.ok) {
                setError(data.mensaje || t('error_guardar_perfil'))
            } else {
                onActualizado(data)
            }
        } catch (err) {
            setError(t('error_guardar_perfil'))
        } finally {
            setGuardando(false)
        }
    }

    return (
        <div
            className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}
            role="dialog"
            aria-modal="true"
            aria-label={t('editar_perfil')}
        >
            <div className="w-full max-w-md rounded-2xl p-6 shadow-2xl" style={{ backgroundColor: 'var(--color-superficie)' }}>
                <h2 className="font-bold text-lg mb-4" style={{ color: 'var(--color-texto)' }}>✏️ {t('editar_perfil_de', { nombre: perfil.nombre })}</h2>

                <form onSubmit={guardar} className="flex flex-col gap-4">
                    {/* Avatar */}
                    <div className="flex items-center gap-4">
                        {previewAvatar && (
                            <Image
                                src={previewAvatar}
                                alt={t('foto_perfil')}
                                width={64}
                                height={64}
                                className="rounded-full object-cover"
                            />
                        )}
                        <label className="flex flex-col">
                            <span className="text-xs font-medium mb-1" style={{ color: 'var(--color-texto-secundario)' }}>{t('foto_perfil')}</span>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={manejarAvatar}
                                className="text-sm"
                            />
                        </label>
                    </div>

                    {/* Nombre */}
                    <label className="flex flex-col gap-1">
                        <span className="text-xs font-medium" style={{ color: 'var(--color-texto-secundario)' }}>{t('nombre')}</span>
                        <input
                            type="text"
                            value={nombre}
                            onChange={e => setNombre(e.target.value)}
                            maxLength={50}
                            className="px-4 py-2 rounded-xl text-sm border outline-none"
                            style={{
                                backgroundColor: 'var(--color-fondo-secundario)',
                                color: 'var(--color-texto)',
                                borderColor: 'var(--color-borde)',
                            }}
                        />
                    </label>

                    {/* Bio */}
                    <label className="flex flex-col gap-1">
                        <span className="text-xs font-medium" style={{ color: 'var(--color-texto-secundario)' }}>{t('biografia')}</span>
                        <textarea
                            value={bio}
                            onChange={e => setBio(e.target.value)}
                            rows={3}
                            maxLength={160}
                            className="px-4 py-2 rounded-xl text-sm border outline-none resize-none"
                            style={{
                                backgroundColor: 'var(--color-fondo-secundario)',
                                color: 'var(--color-texto)',
                                borderColor: 'var(--color-borde)',
                            }}
                        />
                    </label>

                    {error && (
                        <p className="text-xs text-red-500">{error}</p>
                    )}

                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onCerrar}
                            className="flex-1 px-4 py-2 rounded-xl font-medium text-sm border cursor-pointer transition-colors"
                            style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                        >
                            {t('cancelar')}
                        </button>
                        <button
                            type="submit"
                            disabled={guardando}
                            className="flex-1 px-4 py-2 rounded-xl font-medium text-sm cursor-pointer border-none text-white transition-colors disabled:opacity-50"
                            style={{ backgroundColor: '#1A56DB' }}
                        >
                            {guardando ? t('guardando') : t('guardar_cambios')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
