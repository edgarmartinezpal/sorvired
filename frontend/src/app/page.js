'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useUser } from './components/UserProvider'
import TarjetaPublicacion from './components/TarjetaPublicacion'
import { useInfiniteScroll } from '../hooks/useInfiniteScroll'
import { useLanguage } from '../contexts/LanguageContext'

export default function PaginaInicio() {
    const { usuario, cargando: cargandoUsuario } = useUser()
    const { t } = useLanguage()
    const [publicaciones, setPublicaciones] = useState([])
    const [pagina, setPagina] = useState(1)
    const [hayMas, setHayMas] = useState(true)
    const [cargandoInicial, setCargandoInicial] = useState(true)
    const [error, setError] = useState(null)

    const cargarPublicaciones = useCallback(async (paginaActual = 1, reset = false) => {
        try {
            const token = typeof window !== 'undefined' ? (localStorage.getItem('token') || sessionStorage.getItem('token')) : null
            const headers = {}
            if (token) headers['Authorization'] = `Bearer ${token}`

            const res = await fetch(`/api/publicaciones/feed?pagina=${paginaActual}&limite=10`, { headers })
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
            setError(t('error_carga_publicaciones'))
        } finally {
            setCargandoInicial(false)
        }
    }, [t])

    useEffect(() => {
        if (!cargandoUsuario) {
            cargarPublicaciones(1, true)
        }
    }, [cargandoUsuario, cargarPublicaciones])

    const cargarMas = useCallback(async () => {
        await cargarPublicaciones(pagina + 1)
    }, [pagina, cargarPublicaciones])

    const { ultimoElementoRef, cargando: cargandoMas } = useInfiniteScroll(cargarMas, hayMas)

    const refrescar = () => {
        setCargandoInicial(true)
        cargarPublicaciones(1, true)
    }

    if (cargandoUsuario) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-sorvired-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p style={{ color: 'var(--color-texto-secundario)' }}>{t('cargando')}</p>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-2xl mx-auto px-4 py-6">
            {/* Header de bienvenida */}
            <div className="mb-6">
                {usuario ? (
                    <h1 className="text-accesible-2xl font-bold m-0" style={{ color: 'var(--color-texto)' }}>
                        {t('hola', { nombre: usuario.nombre })}
                    </h1>
                ) : (
                    <div className="card p-6 text-center">
                        <Image
                            src="/logo-sorvired-2.png"
                            alt="SorviRed"
                            width={80}
                            height={80}
                            className="mx-auto mb-4 rounded-2xl"
                        />
                        <h1 className="text-accesible-xl font-bold mb-2 m-0" style={{ color: 'var(--color-texto)' }}>
                            {t('bienvenido_titulo')}
                        </h1>
                        <p className="text-accesible-base mb-4 m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                            {t('bienvenido_subtitulo')}
                        </p>
                        <div className="flex items-center justify-center gap-3 flex-wrap">
                            <Link href="/login" className="btn-accesible btn-primario">{t('iniciar_sesion')}</Link>
                            <Link href="/registro" className="btn-accesible btn-neutro">{t('crear_cuenta')}</Link>
                        </div>
                    </div>
                )}
            </div>

            {/* Error */}
            {error && (
                <div className="card p-4 mb-4 border-l-4 border-l-peligro-500" role="alert">
                    <p className="text-sm m-0" style={{ color: 'var(--color-texto)' }}>{error}</p>
                    <button
                        onClick={refrescar}
                        className="text-sm font-medium mt-2 cursor-pointer border-none bg-transparent text-sorvired-500"
                    >
                        {t('reintentar')}
                    </button>
                </div>
            )}

            {/* Cargando inicial */}
            {cargandoInicial && (
                <div className="flex flex-col gap-4">
                    {[1, 2, 3].map(i => (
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

            {/* Lista de publicaciones */}
            {!cargandoInicial && publicaciones.length === 0 && !error && (
                <div className="card p-8 text-center">
                    <p className="text-5xl mb-4">📭</p>
                    <h2 className="text-accesible-lg font-semibold mb-2 m-0" style={{ color: 'var(--color-texto)' }}>
                        {t('sin_contenido')}
                    </h2>
                    <p className="text-sm m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                        {usuario
                            ? t('mensaje_primer_post')
                            : t('necesitas_cuenta_publicar')}
                    </p>
                </div>
            )}

            {!cargandoInicial && publicaciones.map((pub, index) => (
                <div
                    key={pub._id}
                    ref={index === publicaciones.length - 1 ? ultimoElementoRef : null}
                >
                    <TarjetaPublicacion
                        publicacion={pub}
                        onActualizar={refrescar}
                    />
                </div>
            ))}

            {/* Indicador de carga para infinite scroll */}
            {cargandoMas && (
                <div className="flex items-center justify-center py-8">
                    <div className="w-8 h-8 border-3 border-sorvired-500 border-t-transparent rounded-full animate-spin" />
                    <span className="ml-3 text-sm" style={{ color: 'var(--color-texto-secundario)' }}>
                        {t('cargando_mas')}
                    </span>
                </div>
            )}

            {/* Final del feed */}
            {!hayMas && publicaciones.length > 0 && (
                <div className="text-center py-8">
                    <p className="text-sm" style={{ color: 'var(--color-texto-secundario)' }}>
                        {t('feed_finalizado')}
                    </p>
                </div>
            )}
        </div>
    )
}
