'use client'
import Avatar from '../components/Avatar'
import Link from 'next/link'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '../components/UserProvider'
import { useLanguage } from '../../contexts/LanguageContext'

function IconoUsuarios({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
    )
}

function IconoPublicaciones({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
        </svg>
    )
}

function IconoCorazon({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
        </svg>
    )
}

function IconoMensaje({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 01-.923 1.785A5.969 5.969 0 006 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337z" />
        </svg>
    )
}

function IconoGuardar({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
        </svg>
    )
}

function IconoBloqueo({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
        </svg>
    )
}

function TarjetaStat({ icono: Icono, label, valor, subtexto, color, onClick }) {
    const { idioma } = useLanguage()
    return (
        <button
            onClick={onClick}
            className={`rounded-2xl p-5 border flex gap-4 items-start text-left w-full transition-all ${onClick ? 'cursor-pointer hover:shadow-lg hover:-translate-y-1' : 'cursor-default'}`}
            style={{
                backgroundColor: 'var(--color-superficie)',
                borderColor: 'var(--color-borde)',
            }}
        >
            <div
                className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: `${color}20` }}
            >
                <Icono className="w-6 h-6" style={{ color }} />
            </div>
            <div className="min-w-0">
                <p className="text-2xl font-bold m-0" style={{ color: 'var(--color-texto)' }}>
                    {valor?.toLocaleString(idioma === 'en' ? 'en-US' : idioma === 'zh' ? 'zh-CN' : idioma === 'ja' ? 'ja-JP' : idioma === 'ru' ? 'ru-RU' : 'es-ES') ?? '—'}
                </p>
                <p className="text-sm font-medium m-0" style={{ color: 'var(--color-texto)' }}>{label}</p>
                {subtexto && (
                    <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--color-texto-secundario)' }}>{subtexto}</p>
                )}
            </div>
        </button>
    )
}

function AdminListTable({ titulo, filtroInicial, onCerrar }) {
    const { t, idioma } = useLanguage()
    const [usuarios, setUsuarios] = useState([])
    const [total, setTotal] = useState(0)
    const [pagina, setPagina] = useState(1)
    const [totalPaginas, setTotalPaginas] = useState(1)
    const [cargando, setCargando] = useState(true)
    const [sort, setSort] = useState('createdAt')
    const [order, setOrder] = useState('desc')
    const [busqueda, setBusqueda] = useState('')

    const cargarUsuarios = async () => {
        setCargando(true)
        try {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
            let url = `/api/admin/usuarios?pagina=${pagina}&limite=25&sort=${sort}&order=${order}`
            if (filtroInicial.rol) url += `&rol=${filtroInicial.rol}`
            if (filtroInicial.bloqueadoMod !== undefined) url += `&bloqueadoMod=${filtroInicial.bloqueadoMod}`
            if (busqueda) url += `&q=${encodeURIComponent(busqueda)}`

            const res = await fetch(url, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (!res.ok) throw new Error(t('error_carga_usuarios') || 'Error al cargar usuarios')
            const data = await res.json()
            setUsuarios(data.usuarios)
            setTotal(data.total)
            setTotalPaginas(data.totalPaginas)
        } catch (err) {
            console.error(err)
        } finally {
            setCargando(false)
        }
    }

    useEffect(() => {
        cargarUsuarios()
    }, [pagina, sort, order, filtroInicial])

    const handleSearch = (e) => {
        e.preventDefault()
        setPagina(1)
        cargarUsuarios()
    }

    const toggleSort = (field) => {
        if (sort === field) {
            setOrder(order === 'asc' ? 'desc' : 'asc')
        } else {
            setSort(field)
            setOrder('desc')
        }
        setPagina(1)
    }

    return (
        <div className="fixed inset-0 z-[1001] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div
                className="w-full max-w-5xl max-h-[90vh] rounded-3xl overflow-hidden flex flex-col shadow-2xl border animate-scale-in"
                style={{ backgroundColor: 'var(--color-superficie)', borderColor: 'var(--color-borde)' }}
            >
                {/* Cabecera Modal */}
                <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: 'var(--color-borde)' }}>
                    <div>
                        <h2 className="text-xl font-bold m-0" style={{ color: 'var(--color-texto)' }}>{titulo}</h2>
                        <p className="text-sm m-0" style={{ color: 'var(--color-texto-secundario)' }}>{t('usuarios_encontrados', { total })}</p>
                    </div>
                    <button
                        onClick={onCerrar}
                        className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white/10 transition-colors border-none bg-transparent cursor-pointer"
                        style={{ color: 'var(--color-texto)' }}
                    >
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                {/* Filtros */}
                <div className="p-4 bg-white/5 border-b flex flex-wrap gap-4 items-center justify-between" style={{ borderColor: 'var(--color-borde)' }}>
                    <form onSubmit={handleSearch} className="flex-1 max-w-md relative">
                        <input
                            type="text"
                            placeholder={t('buscar_admin_placeholder')}
                            className="w-full h-10 pl-4 pr-10 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-sorvired-400 transition-all"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                        />
                        <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-gray-400 cursor-pointer">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        </button>
                    </form>
                </div>

                {/* Tabla */}
                <div className="flex-1 overflow-auto">
                    {cargando ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="w-10 h-10 border-4 border-sorvired-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : (
                        <table className="w-full text-left border-collapse">
                            <thead className="sticky top-0 z-10" style={{ backgroundColor: 'var(--color-superficie)' }}>
                                <tr className="border-b" style={{ borderColor: 'var(--color-borde)' }}>
                                    <th className="p-4 text-xs font-bold uppercase tracking-wider cursor-pointer hover:bg-white/5" onClick={() => toggleSort('nombre')} style={{ color: 'var(--color-texto-secundario)' }}>
                                        {t('tabla_usuario')} {sort === 'nombre' && (order === 'asc' ? '↑' : '↓')}
                                    </th>
                                    <th className="p-4 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-texto-secundario)' }}>{t('tabla_roles')}</th>
                                    <th className="p-4 text-xs font-bold uppercase tracking-wider cursor-pointer hover:bg-white/5" onClick={() => toggleSort('createdAt')} style={{ color: 'var(--color-texto-secundario)' }}>
                                        {t('tabla_registro')} {sort === 'createdAt' && (order === 'asc' ? '↑' : '↓')}
                                    </th>
                                    <th className="p-4 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-texto-secundario)' }}>{t('tabla_estado')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {usuarios.map(u => (
                                    <tr key={u._id} className="border-b transition-colors hover:bg-white/5" style={{ borderColor: 'var(--color-borde)' }}>
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <Avatar src={u.avatar} alt={u.nombre} className="w-9 h-9 rounded-full object-cover" />
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-sm m-0" style={{ color: 'var(--color-texto)' }}>{u.nombre}</p>
                                                    <p className="text-xs m-0 opacity-60 truncate" style={{ color: 'var(--color-texto)' }}>{u.correo}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex gap-1 flex-wrap">
                                                {u.rols?.map(r => (
                                                    <span key={r} className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white ${r === 'admin' ? 'bg-amber-600' : r === 'mod' ? 'bg-blue-600' : r === 'creador' ? 'bg-purple-600' : 'bg-gray-500'}`}>
                                                        {t('rol_' + r)}
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <p className="text-xs m-0" style={{ color: 'var(--color-texto)' }}>{new Date(u.createdAt).toLocaleDateString(idioma === 'en' ? 'en-US' : idioma === 'zh' ? 'zh-CN' : idioma === 'ja' ? 'ja-JP' : idioma === 'ru' ? 'ru-RU' : 'es-ES')}</p>
                                            <p className="text-[10px] m-0 opacity-60" style={{ color: 'var(--color-texto)' }}>{new Date(u.createdAt).toLocaleTimeString(idioma === 'en' ? 'en-US' : idioma === 'zh' ? 'zh-CN' : idioma === 'ja' ? 'ja-JP' : idioma === 'ru' ? 'ru-RU' : 'es-ES', { hour: '2-digit', minute: '2-digit' })}</p>
                                        </td>
                                        <td className="p-4">
                                            {u.bloqueadoMod ? (
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-500/10 text-red-500 border border-red-500/20">{t('estado_bloqueado')}</span>
                                            ) : (
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-green-500/10 text-green-500 border border-green-500/20">{t('estado_activo')}</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {usuarios.length === 0 && (
                                    <tr>
                                        <td colSpan="4" className="p-10 text-center text-sm" style={{ color: 'var(--color-texto-secundario)' }}>{t('sin_usuarios_encontrados')}</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Paginación */}
                <div className="p-4 border-t flex items-center justify-between" style={{ borderColor: 'var(--color-borde)' }}>
                    <p className="text-xs" style={{ color: 'var(--color-texto-secundario)' }}>{t('pagina_de', { pagina, totalPaginas })}</p>
                    <div className="flex gap-2">
                        <button
                            disabled={pagina <= 1 || cargando}
                            onClick={() => setPagina(pagina - 1)}
                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold disabled:opacity-30 disabled:cursor-not-allowed transition-all border-none text-white cursor-pointer"
                        >
                            {t('anterior')}
                        </button>
                        <button
                            disabled={pagina >= totalPaginas || cargando}
                            onClick={() => setPagina(pagina + 1)}
                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold disabled:opacity-30 disabled:cursor-not-allowed transition-all border-none text-white cursor-pointer"
                        >
                            {t('siguiente')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default function PanelAdmin() {
    const { t, idioma } = useLanguage()
    const { usuario, loading } = useUser()
    const router = useRouter()
    const [estadisticas, setEstadisticas] = useState(null)
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState(null)

    // Estado para la tabla interactiva
    const [tablaActiva, setTablaActiva] = useState(null) // { titulo, filtro }

    const esAdmin = usuario?.rols?.includes('admin') || usuario?.rols?.includes('creador')

    useEffect(() => {
        if (!loading && !esAdmin) {
            router.replace('/')
        }
    }, [loading, esAdmin, router])

    useEffect(() => {
        if (!esAdmin) return
        const token = localStorage.getItem('token') || sessionStorage.getItem('token')
        fetch('/api/admin/estadisticas', {
            headers: { 'Authorization': `Bearer ${token}` },
        })
            .then(res => {
                if (!res.ok) throw new Error(t('error_estadisticas'))
                return res.json()
            })
            .then(data => {
                setEstadisticas(data)
                setCargando(false)
            })
            .catch(err => {
                setError(err.message)
                setCargando(false)
            })
    }, [esAdmin])

    if (loading || (!esAdmin && !loading)) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin" />
            </div>
        )
    }

    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            {/* Cabecera */}
            <div className="flex items-center gap-3 mb-8">
                <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                    style={{ backgroundColor: '#D9770620' }}
                >
                    ⭐
                </div>
                <div>
                    <h1 className="text-2xl font-bold m-0" style={{ color: 'var(--color-texto)' }}>{t('panel_admin_titulo')}</h1>
                    <p className="text-sm m-0" style={{ color: 'var(--color-texto-secundario)' }}>{t('panel_admin_subtitulo')}</p>
                </div>
            </div>

            {error && (
                <div className="rounded-xl p-4 mb-6 text-sm" style={{ backgroundColor: '#7F1D1D20', color: '#EF4444' }}>
                    ⚠️ {error}
                </div>
            )}

            {cargando ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {[...Array(6)].map((_, i) => (
                        <div key={i} className="rounded-2xl p-5 border animate-pulse h-28" style={{ backgroundColor: 'var(--color-superficie)', borderColor: 'var(--color-borde)' }} />
                    ))}
                </div>
            ) : estadisticas && (
                <>
                    {/* Usuarios */}
                    <h2 className="text-base font-bold mb-3 uppercase tracking-wider" style={{ color: 'var(--color-texto-secundario)' }}>
                        {t('usuarios_label')}
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
                        <TarjetaStat
                            icono={IconoUsuarios}
                            label={t('usuarios_registrados')}
                            valor={estadisticas.usuarios.total}
                            subtexto={`+${estadisticas.usuarios.hoy} ${t('hoy')} · +${estadisticas.usuarios.ultimaSemana} ${t('esta_semana')}`}
                            color="#1A56DB"
                            onClick={() => setTablaActiva({ titulo: t('listado_usuarios'), filtro: {} })}
                        />
                        <TarjetaStat
                            icono={IconoUsuarios}
                            label={t('administradores_titulo')}
                            valor={estadisticas.usuarios.administradores}
                            color="#D97706"
                            onClick={() => setTablaActiva({ titulo: t('administradores_titulo'), filtro: { rol: 'admin' } })}
                        />
                        <TarjetaStat
                            icono={IconoUsuarios}
                            label={t('moderadores_titulo')}
                            valor={estadisticas.usuarios.moderadores}
                            color="#1A56DB"
                            onClick={() => setTablaActiva({ titulo: t('moderadores_titulo'), filtro: { rol: 'mod' } })}
                        />
                        <TarjetaStat
                            icono={IconoBloqueo}
                            label={t('cuentas_bloqueadas_mod_stat')}
                            valor={estadisticas.usuarios.bloqueadosMod}
                            color="#DC2626"
                            onClick={() => setTablaActiva({ titulo: t('cuentas_bloqueadas_mod_stat'), filtro: { bloqueadoMod: true } })}
                        />
                    </div>

                    {/* Publicaciones */}
                    <h2 className="text-base font-bold mb-3 uppercase tracking-wider" style={{ color: 'var(--color-texto-secundario)' }}>
                        {t('contenido_label')}
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
                        <TarjetaStat
                            icono={IconoPublicaciones}
                            label={t('publicaciones')}
                            valor={estadisticas.publicaciones.total}
                            subtexto={`+${estadisticas.publicaciones.hoy} ${t('hoy')}`}
                            color="#059669"
                        />
                        <TarjetaStat
                            icono={IconoCorazon}
                            label={t('likes_totales')}
                            valor={estadisticas.interacciones.totalLikes}
                            color="#E11D48"
                        />
                        <TarjetaStat
                            icono={IconoGuardar}
                            label={t('guardados_totales')}
                            valor={estadisticas.interacciones.totalGuardados}
                            color="#7C3AED"
                        />
                        <TarjetaStat
                            icono={IconoMensaje}
                            label={t('comentarios')}
                            valor={estadisticas.interacciones.totalComentarios}
                            color="#0891B2"
                        />
                        <TarjetaStat
                            icono={IconoMensaje}
                            label={t('conversaciones')}
                            valor={estadisticas.mensajeria.totalConversaciones}
                            color="#7C3AED"
                        />
                        <TarjetaStat
                            icono={IconoMensaje}
                            label={t('mensajes_enviados')}
                            valor={estadisticas.mensajeria.totalMensajes}
                            color="#0891B2"
                        />
                    </div>

                    {/* Usuarios recientes */}
                    {estadisticas.usuariosRecientes?.length > 0 && (
                        <>
                            <h2 className="text-base font-bold mb-3 uppercase tracking-wider" style={{ color: 'var(--color-texto-secundario)' }}>
                                {t('ultimos_registros')}
                            </h2>
                            <div
                                className="rounded-2xl border overflow-hidden"
                                style={{ backgroundColor: 'var(--color-superficie)', borderColor: 'var(--color-borde)' }}
                            >
                                {estadisticas.usuariosRecientes.map((u, i) => (
                                    <Link
                                        key={u._id}
                                        href={`/perfil/${u._id}`}
                                        className="flex items-center gap-3 px-5 py-3 transition-opacity hover:opacity-80 no-underline"
                                        style={{
                                            borderTopWidth: i > 0 ? '1px' : '0',
                                            borderTopStyle: 'solid',
                                            borderTopColor: 'var(--color-borde)',
                                            color: 'var(--color-texto)',
                                        }}
                                    >
                                        <Avatar
                                            src={u.avatar}
                                            alt={u.nombre}
                                            className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-sm m-0 truncate flex items-center gap-1.5">
                                                {u.nombre}
                                                {u.rols?.includes('admin') && (
                                                    <span className="text-xs font-bold px-1.5 py-0.5 rounded-full text-white" style={{ backgroundColor: '#D97706' }}>{t('rol_admin')}</span>
                                                )}
                                                {!u.rols?.includes('admin') && u.rols?.includes('mod') && (
                                                    <span className="text-xs font-bold px-1.5 py-0.5 rounded-full text-white" style={{ backgroundColor: '#1A56DB' }}>{t('rol_mod')}</span>
                                                )}
                                                {u.bloqueadoMod && (
                                                    <span className="text-xs font-bold px-1.5 py-0.5 rounded-full" style={{ backgroundColor: '#DC262620', color: '#DC2626' }}>{t('estado_bloqueado')}</span>
                                                )}
                                            </p>
                                        </div>
                                        <time className="text-xs flex-shrink-0" style={{ color: 'var(--color-texto-secundario)' }}>
                                            {new Date(u.createdAt).toLocaleDateString(idioma === 'en' ? 'en-US' : idioma === 'zh' ? 'zh-CN' : idioma === 'ja' ? 'ja-JP' : idioma === 'ru' ? 'ru-RU' : 'es-ES')}
                                        </time>
                                    </Link>
                                ))}
                            </div>
                        </>
                    )}
                </>
            )}

            {/* Tabla modal interactiva */}
            {tablaActiva && (
                <AdminListTable
                    titulo={tablaActiva.titulo}
                    filtroInicial={tablaActiva.filtro}
                    onCerrar={() => setTablaActiva(null)}
                />
            )}
        </div>
    )
}
