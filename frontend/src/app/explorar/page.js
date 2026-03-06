'use client'

import useSWR from 'swr'
import Image from 'next/image'
import Avatar from '../components/Avatar'
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useUser } from '../components/UserProvider'
import TarjetaPublicacion from '../components/TarjetaPublicacion'
import Link from 'next/link'
import { useLanguage } from '../../contexts/LanguageContext'

const fetcher = async (url) => {
    const token = typeof window !== 'undefined' ? (localStorage.getItem('token') || sessionStorage.getItem('token')) : null
    const headers = token ? { Authorization: `Bearer ${token}` } : {}
    const res = await fetch(url, { headers })
    if (!res.ok) throw new Error('Error')
    return res.json()
}

function IconoBuscar({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
        </svg>
    )
}

function IconoTendencia({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 00.495-7.467 5.99 5.99 0 00-1.925 3.546 5.974 5.974 0 01-2.133-1.001A3.75 3.75 0 0012 18z" />
        </svg>
    )
}

function IconoUsuarios({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
    )
}

export default function ExplorarPage() {
    const { t } = useLanguage()
    const { usuario } = useUser()
    const [busqueda, setBusqueda] = useState('')
    const [resultados, setResultados] = useState(null)
    const [buscando, setBuscando] = useState(false)
    const timeoutRef = useRef(null)

    // Cargar tendencias (publicaciones populares) con SWR
    const { data: dataPubs, isLoading: cargandoTrend } = useSWR(
        '/api/publicaciones/feed?pagina=1&limite=6',
        fetcher
    )
    const tendencias = useMemo(() => {
        return (dataPubs?.publicaciones || [])
            .sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0))
    }, [dataPubs])

    // Cargar usuarios sugeridos con SWR
    const { data: dataUsuarios, isLoading: cargandoSuj } = useSWR(
        '/api/busqueda?q=',
        fetcher
    )
    const usuariosSugeridos = useMemo(() => {
        return (dataUsuarios?.usuarios || [])
            .filter(u => !usuario || u._id !== usuario._id)
            .slice(0, 6)
    }, [dataUsuarios, usuario])

    const cargandoInicial = cargandoTrend || cargandoSuj

    // Búsqueda con debounce
    useEffect(() => {
        if (busqueda.trim().length === 0) {
            setResultados(null)
            setBuscando(false)
            return
        }

        setBuscando(true)
        if (timeoutRef.current) clearTimeout(timeoutRef.current)

        timeoutRef.current = setTimeout(async () => {
            try {
                const token = typeof window !== 'undefined' ? (localStorage.getItem('token') || sessionStorage.getItem('token')) : null
                const headers = token ? { Authorization: `Bearer ${token}` } : {}
                const res = await fetch(`/api/busqueda?q=${encodeURIComponent(busqueda)}`, { headers })
                if (!res.ok) {
                    const texto = await res.text()
                    console.error('Error HTTP en búsqueda:', res.status, texto)
                    setResultados(null)
                } else {
                    const contentType = res.headers.get('content-type') || ''
                    if (!contentType.includes('application/json')) {
                        const texto = await res.text()
                        console.error('Respuesta no JSON en búsqueda:', res.status, texto)
                        setResultados(null)
                    } else {
                        const data = await res.json()
                        setResultados(data)
                    }
                }
            } catch (err) {
                console.error('Error en búsqueda:', err)
            } finally {
                setBuscando(false)
            }
        }, 400)

        return () => clearTimeout(timeoutRef.current)
    }, [busqueda])

    const recargar = useCallback(() => {
        setBusqueda('')
        setResultados(null)
    }, [])

    const hayResultados = resultados && (resultados.usuarios?.length > 0 || resultados.publicaciones?.length > 0)
    const sinResultados = resultados && !hayResultados

    return (
        <div className="max-w-3xl mx-auto px-4 py-6">
            {/* Cabecera */}
            <h1 className="text-accesible-2xl font-bold mb-2 m-0" style={{ color: 'var(--color-texto)' }}>
                🔍 {t('explorar')}
            </h1>
            <p className="text-sm mb-6 m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                {t('desc_explorar')}
            </p>

            {/* Barra de búsqueda */}
            <div className="relative mb-8">
                <IconoBuscar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: 'var(--color-texto-secundario)' }} />
                <input
                    type="search"
                    className="input-accesible input-accesible--con-icono pr-4"
                    placeholder={t('placeholder_buscar_explorar')}
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    aria-label={t('placeholder_buscar_explorar')}
                    style={{ fontSize: '1.05rem' }}
                />
                {busqueda && (
                    <button
                        onClick={() => { setBusqueda(''); setResultados(null) }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg border-none bg-transparent cursor-pointer"
                        style={{ color: 'var(--color-texto-secundario)' }}
                        aria-label={t('limpiar_busqueda')}
                    >
                        ✕
                    </button>
                )}
            </div>

            {/* Estado de búsqueda */}
            {buscando && (
                <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-3 border-sorvired-500 border-t-transparent rounded-full animate-spin" />
                    <span className="ml-3 text-sm" style={{ color: 'var(--color-texto-secundario)' }}>{t('buscando')}</span>
                </div>
            )}

            {/* Resultados de búsqueda */}
            {!buscando && resultados && (
                <div className="mb-8">
                    {/* Usuarios encontrados */}
                    {resultados.usuarios?.length > 0 && (
                        <div className="mb-6">
                            <h2 className="flex items-center gap-2 text-accesible-base font-bold mb-4 m-0" style={{ color: 'var(--color-texto)' }}>
                                <IconoUsuarios className="w-5 h-5" style={{ color: '#059669' }} />
                                {t('usuarios')} ({resultados.usuarios.length})
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {resultados.usuarios.map(u => (
                                    <Link
                                        key={u._id}
                                        href={`/perfil/${u._id}`}
                                        className="card p-4 flex items-center gap-3 hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
                                    >
                                        <Avatar
                                            src={u.avatar}
                                            alt={u.nombre}
                                            className="w-12 h-12 rounded-full object-cover border-2"
                                            style={{ borderColor: '#059669' }}
                                        />
                                        <div className="min-w-0">
                                            <p className="font-semibold text-sm m-0 truncate" style={{ color: 'var(--color-texto)' }}>
                                                {u.nombre}
                                            </p>
                                            {u.bio && (
                                                <p className="text-xs m-0 truncate" style={{ color: 'var(--color-texto-secundario)' }}>
                                                    {u.bio}
                                                </p>
                                            )}
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Publicaciones encontradas */}
                    {resultados.publicaciones?.length > 0 && (
                        <div>
                            <h2 className="flex items-center gap-2 text-accesible-base font-bold mb-4 m-0" style={{ color: 'var(--color-texto)' }}>
                                <IconoTendencia className="w-5 h-5" style={{ color: '#1A56DB' }} />
                                {t('publicaciones')} ({resultados.publicaciones.length})
                            </h2>
                            {resultados.publicaciones.map(pub => (
                                <TarjetaPublicacion key={pub._id} publicacion={pub} onActualizar={recargar} />
                            ))}
                        </div>
                    )}

                    {/* Sin resultados */}
                    {sinResultados && (
                        <div className="card p-8 text-center">
                            <p className="text-5xl mb-4">🤷</p>
                            <p className="text-sm m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                                {t('sin_resultados', { busqueda })}
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Contenido por defecto (sin búsqueda activa) */}
            {!busqueda && (
                <>
                    {/* Usuarios sugeridos */}
                    {cargandoInicial ? (
                        <div className="mb-8">
                            <div className="h-5 w-40 rounded mb-4" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                {[1, 2, 3].map(i => (
                                    <div key={i} className="card p-4 animate-pulse">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="w-14 h-14 rounded-full" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                                            <div className="h-4 w-20 rounded" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : usuariosSugeridos.length > 0 && (
                        <div className="mb-8">
                            <h2 className="flex items-center gap-2 text-accesible-base font-bold mb-4 m-0" style={{ color: 'var(--color-texto)' }}>
                                <IconoUsuarios className="w-5 h-5" style={{ color: '#059669' }} />
                                {t('comunidad_usuarios')}
                            </h2>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                {usuariosSugeridos.map(u => (
                                    <Link
                                        key={u._id}
                                        href={`/perfil/${u._id}`}
                                        className="card p-4 flex flex-col items-center gap-3 text-center hover:shadow-lg transition-all duration-200 hover:-translate-y-1"
                                    >
                                        <Avatar
                                            src={u.avatar}
                                            alt={u.nombre}
                                            className="w-14 h-14 rounded-full object-cover border-2"
                                            style={{ borderColor: '#059669' }}
                                        />
                                        <div>
                                            <p className="font-semibold text-sm m-0 truncate" style={{ color: 'var(--color-texto)' }}>
                                                {u.nombre}
                                            </p>
                                            {u.bio && (
                                                <p className="text-xs m-0 mt-1 line-clamp-2" style={{ color: 'var(--color-texto-secundario)' }}>
                                                    {u.bio}
                                                </p>
                                            )}
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Publicaciones populares */}
                    {cargandoInicial ? (
                        <div>
                            <div className="h-5 w-48 rounded mb-4" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                            {[1, 2].map(i => (
                                <div key={`tend-skele-${i}`} className="card p-4 mb-4 animate-pulse">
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
                    ) : tendencias.length > 0 && (
                        <div>
                            <h2 className="flex items-center gap-2 text-accesible-base font-bold mb-4 m-0" style={{ color: 'var(--color-texto)' }}>
                                <IconoTendencia className="w-5 h-5" style={{ color: '#DC2626' }} />
                                {t('populares')}
                            </h2>
                            {tendencias.map(pub => (
                                <TarjetaPublicacion key={pub._id} publicacion={pub} onActualizar={() => { }} />
                            ))}
                        </div>
                    )}

                    {!cargandoInicial && tendencias.length === 0 && usuariosSugeridos.length === 0 && (
                        <div className="card p-8 text-center">
                            <p className="text-5xl mb-4">🌱</p>
                            <p className="text-sm m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                                {t('sin_contenido_explorar')}
                            </p>
                            <Link href="/publicar" className="btn-accesible btn-exito mt-4 inline-flex">
                                {t('crear_publicacion')}
                            </Link>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
