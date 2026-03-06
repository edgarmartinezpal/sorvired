'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useLanguage } from '../../../contexts/LanguageContext'
import TarjetaPublicacion from '../../components/TarjetaPublicacion'

export default function PublicacionPage() {
    const { t } = useLanguage()
    const params = useParams()
    const [publicacion, setPublicacion] = useState(null)
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState(null)

    const cargar = async () => {
        try {
            setCargando(true)
            const token = typeof window !== 'undefined'
                ? (localStorage.getItem('token') || sessionStorage.getItem('token'))
                : null
            const headers = token ? { Authorization: `Bearer ${token}` } : {}
            const res = await fetch(`/api/publicaciones/${params.id}`, { headers })

            if (!res.ok) {
                if (res.status === 404) {
                    setError(t('usuario_no_encontrado')) // Or better a specific 'post not found' if I had one
                } else {
                    setError(t('error_carga_publicaciones'))
                }
                return
            }

            const data = await res.json()
            setPublicacion(data)
        } catch (err) {
            console.error(err)
            setError(t('error_carga_publicaciones'))
        } finally {
            setCargando(false)
        }
    }

    useEffect(() => {
        if (params.id) cargar()
    }, [params.id])

    if (cargando) {
        return (
            <div className="max-w-2xl mx-auto px-4 py-8">
                <div className="card p-0">
                    <div className="animate-pulse p-4">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-12 h-12 rounded-full" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                            <div className="flex-1">
                                <div className="h-4 w-1/3 rounded mb-2" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                                <div className="h-3 w-1/5 rounded" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                            </div>
                        </div>
                        <div className="h-4 w-full rounded mb-2" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                        <div className="h-4 w-4/5 rounded mb-2" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                        <div className="h-4 w-2/3 rounded" style={{ backgroundColor: 'var(--color-fondo-secundario)' }} />
                    </div>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="max-w-2xl mx-auto px-4 py-12 text-center">
                <div className="card p-8">
                    <p className="text-5xl mb-4">😕</p>
                    <h1 className="text-lg font-bold mb-2" style={{ color: 'var(--color-texto)' }}>
                        {error}
                    </h1>
                    <p className="text-sm mb-4" style={{ color: 'var(--color-texto-secundario)' }}>
                        La publicación que buscas no existe o ha sido eliminada.
                    </p>
                    <Link href="/" className="btn-accesible btn-primario inline-flex">
                        {t('volver_inicio')}
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-2xl mx-auto px-4 py-6">
            <div className="mb-4">
                <Link
                    href="/"
                    className="inline-flex items-center gap-2 text-sm font-medium transition-colors hover:opacity-80"
                    style={{ color: 'var(--color-texto-secundario)' }}
                >
                    ← {t('volver_inicio')}
                </Link>
            </div>

            <TarjetaPublicacion
                publicacion={publicacion}
                onActualizar={cargar}
            />
        </div>
    )
}
