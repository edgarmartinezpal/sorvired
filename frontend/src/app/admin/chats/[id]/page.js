'use client'
import useSWR from 'swr'
import Image from 'next/image'
import Avatar from '../../../components/Avatar'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useUser } from '../../../components/UserProvider'
import { tiempoRelativo } from '../../../../utils/tiempoRelativo'
import Link from 'next/link'
import TarjetaMensajePublicacion from '../../../components/TarjetaMensajePublicacion'
import { useLanguage } from '../../../../contexts/LanguageContext'

const fetcher = async (url) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) throw new Error('Error')
    return res.json()
}

export default function AdminChatsPage() {
    const { t } = useLanguage()
    const { usuario } = useUser()
    const params = useParams()
    const router = useRouter()
    const usuarioId = params.id
    const scrollRef = useRef(null)

    const [conversacionActiva, setConversacionActiva] = useState(null)
    const [mensajes, setMensajes] = useState([])
    const [cargandoMensajes, setCargandoMensajes] = useState(false)
    const [pagina, setPagina] = useState(1)
    const [hayMas, setHayMas] = useState(false)
    const [cargandoMas, setCargandoMas] = useState(false)

    const token = useMemo(() => {
        if (typeof window === 'undefined') return null
        return localStorage.getItem('token') || sessionStorage.getItem('token')
    }, [])

    const esAdmin = usuario?.rols && (usuario.rols.includes('admin') || usuario.rols.includes('creador'))

    // Redirigir si no es admin
    useEffect(() => {
        if (usuario && !esAdmin) {
            router.replace('/')
        }
    }, [usuario, esAdmin, router])

    // Perfil con SWR
    const { data: perfilUsuario } = useSWR(
        token && usuarioId ? `/api/perfil/${usuarioId}` : null,
        fetcher
    )

    // Conversaciones con SWR
    const { data: conversacionesData, isLoading: cargandoConversaciones } = useSWR(
        token && usuarioId && esAdmin ? `/api/mensajes/admin/usuario/${usuarioId}/conversaciones` : null,
        fetcher
    )
    const conversaciones = Array.isArray(conversacionesData) ? conversacionesData : []

    // Seleccionar conversación
    const seleccionarConversacion = async (conv) => {
        if (!token) return
        setConversacionActiva(conv)
        setMensajes([])
        setCargandoMensajes(true)
        setPagina(1)

        try {
            const res = await fetch(`/api/mensajes/admin/conversacion/${conv._id}/mensajes?pagina=1&limite=25`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            if (res.ok) {
                const data = await res.json()
                setMensajes(data.mensajes || [])
                setHayMas(data.paginaActual < data.totalPaginas)

                setTimeout(() => {
                    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
                }, 50)
            }
        } catch (err) {
            console.error('Error al cargar mensajes:', err)
        } finally {
            setCargandoMensajes(false)
        }
    }

    const cargarMas = async () => {
        if (!conversacionActiva || !token || cargandoMas || !hayMas) return
        const container = scrollRef.current
        const alturaAntes = container?.scrollHeight ?? 0

        setCargandoMas(true)
        try {
            const sig = pagina + 1
            const res = await fetch(`/api/mensajes/admin/conversacion/${conversacionActiva._id}/mensajes?pagina=${sig}&limite=25`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            if (res.ok) {
                const data = await res.json()
                setMensajes(prev => [...(data.mensajes || []), ...prev])
                setPagina(sig)
                setHayMas(data.paginaActual < data.totalPaginas)
                setTimeout(() => {
                    if (container) container.scrollTop = container.scrollHeight - alturaAntes
                }, 0)
            }
        } finally {
            setCargandoMas(false)
        }
    }

    const nombreConv = (conv) => {
        if (conv.esGrupo && conv.nombreGrupo) return conv.nombreGrupo
        const otros = (conv.participantes || []).filter(p => p._id?.toString() !== usuarioId)
        return otros.map(p => p.nombre).join(', ') || 'Conversación'
    }

    const avatarConv = (conv) => {
        const otros = (conv.participantes || []).filter(p => p._id?.toString() !== usuarioId)
        return otros[0]?.avatar || null
    }

    if (!usuario) return null
    if (!esAdmin) return null

    return (
        <div className="max-w-6xl mx-auto px-4 py-6">
            {/* Banner admin */}
            <div className="mb-4 px-4 py-2 rounded-xl flex items-center gap-2 text-sm font-medium" style={{ backgroundColor: '#7C3AED20', color: '#7C3AED', border: '1px solid #7C3AED50' }}>
                👁️ Modo administrador — Viendo conversaciones de{' '}
                <Link href={perfilUsuario?._id ? `/perfil/${perfilUsuario._id}` : '#'} className="font-bold underline" style={{ color: '#7C3AED' }}>
                    {perfilUsuario?.nombre || '...'}
                </Link>
                <span className="ml-auto text-xs opacity-70">Solo lectura</span>
            </div>

            <div className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)] h-[70vh]">
                {/* Panel izquierdo — lista conversaciones */}
                <div className="rounded-2xl overflow-hidden flex flex-col border" style={{ backgroundColor: 'var(--color-superficie)', borderColor: 'var(--color-borde)' }}>
                    <div className="p-4 border-b font-semibold text-sm" style={{ borderColor: 'var(--color-borde)', color: 'var(--color-texto)' }}>
                        💬 Conversaciones ({conversaciones.length})
                    </div>
                    <div className="flex-1 overflow-y-auto">
                        {cargandoConversaciones ? (
                            <p className="text-center py-8 text-sm" style={{ color: 'var(--color-texto-secundario)' }}>Cargando...</p>
                        ) : conversaciones.length === 0 ? (
                            <p className="text-center py-8 text-sm" style={{ color: 'var(--color-texto-secundario)' }}>Sin conversaciones</p>
                        ) : (
                            conversaciones.map(conv => (
                                <button
                                    key={conv._id}
                                    onClick={() => seleccionarConversacion(conv)}
                                    className="w-full flex items-center gap-3 p-3 text-left border-b cursor-pointer border-none transition-colors"
                                    style={{
                                        backgroundColor: conversacionActiva?._id === conv._id ? 'var(--color-fondo-secundario)' : 'transparent',
                                        borderColor: 'var(--color-borde)',
                                    }}
                                >
                                    <Avatar src={avatarConv(conv)} alt="" className="w-10 h-10 rounded-full object-cover flex-shrink-0" />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-sm truncate m-0" style={{ color: 'var(--color-texto)' }}>{nombreConv(conv)}</p>
                                        <p className="text-xs truncate m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                                            {conv.ultimoMensaje?.texto || 'Sin mensajes'}
                                        </p>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>

                {/* Panel derecho — mensajes */}
                <div className="rounded-2xl overflow-hidden flex flex-col border" style={{ backgroundColor: 'var(--color-superficie)', borderColor: 'var(--color-borde)' }}>
                    {!conversacionActiva ? (
                        <div className="flex-1 flex items-center justify-center">
                            <p className="text-sm" style={{ color: 'var(--color-texto-secundario)' }}>Selecciona una conversación para verla</p>
                        </div>
                    ) : (
                        <>
                            {/* Header conversación */}
                            <div className="p-4 border-b flex items-center gap-3" style={{ borderColor: 'var(--color-borde)' }}>
                                <Avatar src={avatarConv(conversacionActiva)} alt="" className="w-9 h-9 rounded-full object-cover" />
                                <div>
                                    <p className="font-semibold text-sm m-0" style={{ color: 'var(--color-texto)' }}>{nombreConv(conversacionActiva)}</p>
                                    <p className="text-xs m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                                        {conversacionActiva.participantes?.map(p => p.nombre).join(', ')}
                                    </p>
                                </div>
                            </div>

                            {/* Mensajes */}
                            <div
                                ref={scrollRef}
                                className="flex-1 overflow-y-auto p-4 flex flex-col gap-2"
                                onScroll={(e) => { if (e.target.scrollTop === 0 && hayMas && !cargandoMas) cargarMas() }}
                            >
                                {cargandoMas && <p className="text-center text-xs py-1" style={{ color: 'var(--color-texto-secundario)' }}>Cargando más...</p>}
                                {cargandoMensajes ? (
                                    <p className="text-center py-8 text-sm" style={{ color: 'var(--color-texto-secundario)' }}>Cargando mensajes...</p>
                                ) : mensajes.length === 0 ? (
                                    <p className="text-center py-8 text-sm" style={{ color: 'var(--color-texto-secundario)' }}>Sin mensajes</p>
                                ) : (
                                    mensajes.map(msg => {
                                        const esDel = msg.remitente?._id?.toString() === usuarioId
                                        const perfilUrl = msg.remitente?._id ? `/perfil/${msg.remitente._id}` : null
                                        return (
                                            <div key={msg._id} className={`flex ${esDel ? 'justify-end' : 'justify-start'}`}>
                                                <div
                                                    className="max-w-[70%] px-3 py-2 rounded-2xl text-sm"
                                                    style={{
                                                        backgroundColor: esDel ? '#1A56DB' : 'var(--color-fondo-secundario)',
                                                        color: esDel ? '#fff' : 'var(--color-texto)',
                                                    }}
                                                >
                                                    {!esDel && (
                                                        <div className="flex items-center gap-1 mb-0.5">
                                                            {msg.remitente?.avatar && perfilUrl && (
                                                                <Link href={perfilUrl} tabIndex={-1}>
                                                                    <Image
                                                                        src={msg.remitente.avatar}
                                                                        alt=""
                                                                        width={20}
                                                                        height={20}
                                                                        className="rounded-full object-cover"
                                                                    />
                                                                </Link>
                                                            )}
                                                            <Link
                                                                href={perfilUrl || '#'}
                                                                className="text-xs font-semibold opacity-70 hover:opacity-100 transition-opacity"
                                                                style={{ color: 'inherit', textDecoration: 'none' }}
                                                            >
                                                                {msg.remitente?.nombre}
                                                            </Link>
                                                        </div>
                                                    )}
                                                    {msg.texto && <p className="m-0">{msg.texto}</p>}
                                                    {msg.publicacionCompartida && (
                                                        <TarjetaMensajePublicacion
                                                            publicacion={msg.publicacionCompartida}
                                                            esMio={esDel}
                                                        />
                                                    )}
                                                    <p className="text-xs m-0 mt-0.5 opacity-60 text-right">{tiempoRelativo(msg.createdAt, t)}</p>
                                                </div>
                                            </div>
                                        )
                                    })
                                )}
                            </div>

                            {/* Barra inferior — sólo lectura */}
                            <div className="p-3 border-t flex items-center gap-2" style={{ borderColor: 'var(--color-borde)', backgroundColor: 'var(--color-fondo-secundario)' }}>
                                <span className="text-xs" style={{ color: 'var(--color-texto-secundario)' }}>🔒 Modo solo lectura — no puedes enviar mensajes aquí</span>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className="mt-4">
                <button onClick={() => router.back()} className="btn-accesible btn-secundario text-sm">← Volver al perfil</button>
            </div>
        </div>
    )
}
