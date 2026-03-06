'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useUser } from './UserProvider'
import { useSpamCooldown } from '../../hooks/useSpamCooldown'
import { tiempoRelativo } from '../../utils/tiempoRelativo'
import { useLanguage } from '../../contexts/LanguageContext'
import Avatar from './Avatar'

// === ICONOS SVG AUXILIARES PARA INTERACCIONES ===

function IconoCorazon({ className, lleno }) {
    if (lleno) {
        return (
            <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
            </svg>
        )
    }
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
        </svg>
    )
}

function IconoComentar({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 01-.923 1.785A5.969 5.969 0 006 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337z" />
        </svg>
    )
}

function IconoCompartir({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
        </svg>
    )
}

function IconoGuardar({ className, lleno }) {
    if (lleno) {
        return (
            <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M6.32 2.577a49.255 49.255 0 0111.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 01-1.085.67L12 18.089l-7.165 3.583A.75.75 0 013.75 21V5.507c0-1.47 1.073-2.756 2.57-2.93z" clipRule="evenodd" />
            </svg>
        )
    }
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
        </svg>
    )
}

function IconoTranscripcion({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
    )
}

// JERARQUÍA DE ROLES: Determina quién puede moderar a quién
const nivelRolLocal = (rols = []) => {
    if (rols.includes('creador')) return 3
    if (rols.includes('admin')) return 2
    if (rols.includes('mod')) return 1
    return 0
}

/**
 * COMPONENTE: TARJETA DE PUBLICACIÓN
 * Representa un post individual con soporte para imágenes, video, audio, transcripciones y acciones sociales.
 */
export default function TarjetaPublicacion({ publicacion, onActualizar }) {
    const { usuario } = useUser()
    const { t } = useLanguage()

    // ESTADOS LOCALES DE INTERACCIÓN
    const [liked, setLiked] = useState(publicacion.likes?.includes(usuario?._id))
    const [numLikes, setNumLikes] = useState(publicacion.likes?.length || 0)
    const [guardado, setGuardado] = useState(publicacion.guardados?.includes(usuario?._id))
    const [mostrarTranscripcion, setMostrarTranscripcion] = useState(false)
    const [mostrarCompartir, setMostrarCompartir] = useState(false)
    const [mostrarComentarios, setMostrarComentarios] = useState(false)
    const [mostrarLikes, setMostrarLikes] = useState(false)
    const [listaLikes, setListaLikes] = useState([])
    const [cargandoLikes, setCargandoLikes] = useState(false)
    const [nuevoComentario, setNuevoComentario] = useState('')
    const [comentariosPreviewLocal, setComentariosPreviewLocal] = useState(publicacion.comentariosPreview || [])
    const [imagenAmpliada, setImagenAmpliada] = useState(null)

    // Hook para controlar el spam y cooldown entre acciones
    const { bloqueado: bloqueadoAcciones, segundos: cooldownAcciones, verificarRespuesta: verificarAccion } = useSpamCooldown(60)

    const token = typeof window !== 'undefined' ? (localStorage.getItem('token') || sessionStorage.getItem('token')) : null

    // LÓGICA DE PERMISOS Y ROLES
    const esMod = usuario && (usuario.rols?.includes('mod') || usuario.rols?.includes('admin') || usuario.rols?.includes('creador'))
    const esAutor = usuario && publicacion.autor?._id === usuario._id
    const esBloqueadoMod = usuario && usuario.bloqueadoMod && !esMod

    const nivelYo = nivelRolLocal(usuario?.rols || [])
    const nivelAutor = nivelRolLocal(publicacion.autor?.rols || [])

    // Un usuario puede gestionar (editar/borrar) si es el autor O si es un moderador con nivel superior al autor
    const puedeGestionar = !esBloqueadoMod && (esAutor || (esMod && nivelYo > nivelAutor))

    const [menuModAbierto, setMenuModAbierto] = useState(false)
    const [modEditandoTexto, setModEditandoTexto] = useState(false)
    const [modEditandoTranscripcion, setModEditandoTranscripcion] = useState(false)
    const [modTexto, setModTexto] = useState(publicacion.texto || '')
    const [modTranscripcion, setModTranscripcion] = useState(publicacion.transcripcion || '')
    const [modGuardando, setModGuardando] = useState(false)
    const [textoActual, setTextoActual] = useState(publicacion.texto || '')
    const [transcripcionActual, setTranscripcionActual] = useState(publicacion.transcripcion || '')
    const [eliminadoMod, setEliminadoMod] = useState(false)
    const [confirmarEliminarPub, setConfirmarEliminarPub] = useState(false)

    /**
     * ACCIÓN: ELIMINAR PUBLICACIÓN
     * Llama a la API de usuario o de moderador según el rol.
     */
    const modEliminarPublicacion = async () => {
        try {
            const ruta = esMod ? `/api/mod/publicaciones/${publicacion._id}` : `/api/publicaciones/${publicacion._id}`
            const res = await fetch(ruta, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
            })
            if (res.ok) {
                setEliminadoMod(true)
                if (onActualizar) onActualizar()
            }
        } catch (err) {
            console.error('Error al eliminar publicación:', err)
        }
    }

    /**
     * ACCIÓN: GUARDAR EDICIÓN DE TEXTO
     */
    const modGuardarTexto = async () => {
        setModGuardando(true)
        try {
            const ruta = esMod ? `/api/mod/publicaciones/${publicacion._id}/texto` : `/api/publicaciones/${publicacion._id}/texto`
            const res = await fetch(ruta, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ texto: modTexto }),
            })
            if (res.ok) {
                setTextoActual(modTexto)
                setModEditandoTexto(false)
            }
        } catch (err) {
            console.error('Error al editar texto:', err)
        } finally {
            setModGuardando(false)
        }
    }

    /**
     * ACCIÓN: GUARDAR EDICIÓN DE TRANSCRIPCIÓN
     */
    const modGuardarTranscripcion = async () => {
        setModGuardando(true)
        try {
            const ruta = esMod ? `/api/mod/publicaciones/${publicacion._id}/transcripcion` : `/api/publicaciones/${publicacion._id}/transcripcion`
            const res = await fetch(ruta, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ transcripcion: modTranscripcion }),
            })
            if (res.ok) {
                setTranscripcionActual(modTranscripcion)
                setModEditandoTranscripcion(false)
            }
        } catch (err) {
            console.error('Error al editar transcripción:', err)
        } finally {
            setModGuardando(false)
        }
    }

    /**
     * ACCIÓN: DAR O QUITAR LIKE
     */
    const handleLike = async () => {
        if (!usuario) return
        try {
            const res = await fetch(`/api/publicaciones/${publicacion._id}/like`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` },
            })
            if (res.status === 403) return // Bloqueado por moderación
            if (verificarAccion(res)) return
            const data = await res.json()
            setLiked(data.liked)
            setNumLikes(data.likes.length)
        } catch (err) {
            console.error('Error al dar like:', err)
        }
    }

    /**
     * OBTIENE LA LISTA DE USUARIOS QUE DIERON LIKE
     */
    const fetchLikes = async () => {
        if (cargandoLikes) return
        setCargandoLikes(true)
        try {
            const res = await fetch(`/api/publicaciones/${publicacion._id}/likes`)
            if (res.ok) setListaLikes(await res.json())
        } catch (err) {
            console.error('Error al cargar likes:', err)
        } finally {
            setCargandoLikes(false)
        }
    }

    const abrirLikes = async () => {
        setMostrarLikes(true)
        await fetchLikes()
    }

    /**
     * ACCIÓN: GUARDAR EN FAVORITOS
     */
    const handleGuardar = async () => {
        if (!usuario) return
        try {
            const res = await fetch(`/api/publicaciones/${publicacion._id}/guardar`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` },
            })
            if (verificarAccion(res)) return
            const data = await res.json()
            setGuardado(data.guardado)
        } catch (err) {
            console.error('Error al guardar:', err)
        }
    }

    /**
     * ACCIÓN: COMENTAR PUBLICACIÓN
     */
    const handleComentar = async (e) => {
        e.preventDefault()
        if (!usuario || !nuevoComentario.trim()) return
        try {
            const res = await fetch(`/api/comentarios/${publicacion._id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({ texto: nuevoComentario.trim() }),
            })
            if (res.status === 403) return
            if (verificarAccion(res)) return
            const nuevoComentarioData = await res.json()
            setNuevoComentario('')
            // Actualización optimista de la lista de comentarios previa
            setComentariosPreviewLocal(prev => [...prev, nuevoComentarioData].slice(-2))
        } catch (err) {
            console.error('Error al comentar:', err)
        }
    }

    if (eliminadoMod) return null

    return (
        <article
            className="card p-0 mb-4 shadow-sm hover:shadow-md transition-shadow"
            aria-label={t('publicacion_de', { nombre: publicacion.autor?.nombre })}
        >
            {/* CABECERA: Información del autor y fecha */}
            <div className="flex items-center gap-3 p-4 pb-2">
                <Link
                    href={publicacion.autor?._id ? `/perfil/${publicacion.autor._id}` : '#'}
                    className="flex items-center gap-3 min-w-0 flex-1 hover:opacity-80 transition-opacity"
                >
                    <Avatar
                        src={publicacion.autor?.avatar}
                        alt={t('avatar_de', { nombre: publicacion.autor?.nombre })}
                        className="w-12 h-12 rounded-full border-2 flex-shrink-0"
                        style={{ borderColor: 'var(--color-borde)' }}
                    />
                    <div className="min-w-0 flex-1">
                        <p className="font-semibold text-accesible-base m-0 truncate" style={{ color: 'var(--color-texto)' }}>
                            {publicacion.autor?.nombre}
                        </p>
                        <time
                            className="text-xs"
                            style={{ color: 'var(--color-texto-secundario)' }}
                            dateTime={publicacion.createdAt}
                        >
                            {tiempoRelativo(publicacion.createdAt, t)}
                        </time>
                    </div>
                </Link>

                {/* BOTÓN DE ACCIONES (Edición/Moderación) */}
                {puedeGestionar && (
                    <div className="relative flex-shrink-0">
                        <button
                            onClick={() => setMenuModAbierto(v => !v)}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-xs border cursor-pointer transition-colors"
                            style={{
                                backgroundColor: esMod ? '#F59E0B20' : 'var(--color-fondo-secundario)',
                                color: esMod ? '#F59E0B' : 'var(--color-texto)',
                                borderColor: esMod ? '#F59E0B50' : 'var(--color-borde)'
                            }}
                            title={t(esMod ? 'acciones_mod' : 'acciones')}
                            aria-label={t(esMod ? 'acciones_mod' : 'acciones')}
                        >
                            {esMod ? '🛡️' : '⋮'}
                        </button>
                        {menuModAbierto && (
                            <div
                                className="absolute right-0 top-9 z-50 min-w-[180px] rounded-xl shadow-2xl py-2 border animate-scale-in"
                                style={{ backgroundColor: 'var(--color-superficie)', borderColor: 'var(--color-borde)' }}
                            >
                                <button
                                    onClick={() => { setModTexto(textoActual); setModEditandoTexto(true); setMenuModAbierto(false) }}
                                    className="w-full text-left px-4 py-2 text-sm cursor-pointer hover:bg-white/10 transition-colors"
                                    style={{ color: 'var(--color-texto)', backgroundColor: 'transparent', border: 'none' }}
                                >
                                    ✏️ {t('editar_texto')}
                                </button>
                                {(() => {
                                    const tieneVideoOAudio = publicacion.archivos?.some(a => a.tipo === 'video' || a.tipo === 'audio')
                                    return tieneVideoOAudio ? (
                                        <button
                                            onClick={() => { setModTranscripcion(transcripcionActual); setModEditandoTranscripcion(true); setMenuModAbierto(false) }}
                                            className="w-full text-left px-4 py-2 text-sm cursor-pointer hover:bg-white/10 transition-colors"
                                            style={{ color: 'var(--color-texto)', backgroundColor: 'transparent', border: 'none' }}
                                        >
                                            📝 {t('editar_transcripcion')}
                                        </button>
                                    ) : null
                                })()}
                                <hr style={{ borderColor: 'var(--color-borde)', margin: '4px 0' }} />
                                <button
                                    onClick={() => { setMenuModAbierto(false); setConfirmarEliminarPub(true) }}
                                    className="w-full text-left px-4 py-2 text-sm cursor-pointer hover:bg-red-500/10 transition-colors"
                                    style={{ color: '#DC2626', backgroundColor: 'transparent', border: 'none' }}
                                >
                                    🗑️ {t('eliminar_publicacion')}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* CUERPO: Texto de la publicación */}
            <div className="px-4 py-2">
                {modEditandoTexto ? (
                    <div className="flex flex-col gap-2">
                        <textarea
                            value={modTexto}
                            onChange={e => setModTexto(e.target.value)}
                            rows={4}
                            maxLength={2000}
                            className="px-4 py-2 rounded-xl text-sm border outline-none resize-none w-full"
                            style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                        />
                        <div className="flex gap-2">
                            <button onClick={() => setModEditandoTexto(false)} className="px-3 py-1 rounded-lg text-sm border cursor-pointer bg-transparent" style={{ color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}>{t('cancelar')}</button>
                            <button onClick={modGuardarTexto} disabled={modGuardando} className="px-3 py-1 rounded-lg text-sm text-white cursor-pointer border-none disabled:opacity-50" style={{ backgroundColor: '#1A56DB' }}>{modGuardando ? t('guardando') : t('guardar')}</button>
                        </div>
                    </div>
                ) : (
                    <p className="text-accesible-base leading-relaxed m-0 whitespace-pre-wrap" style={{ color: 'var(--color-texto)' }}>
                        {textoActual}
                    </p>
                )}
            </div>

            {/* MULTIMEDIA: Imágenes, Videos y Audios */}
            {publicacion.archivos?.length > 0 && (
                <div className="px-4 pb-2">
                    <div className={`grid gap-2 ${publicacion.archivos.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                        {publicacion.archivos.map((archivo, i) => {
                            // RENDERIZADO DE IMAGEN
                            if (archivo.tipo === 'imagen') {
                                return (
                                    <button
                                        key={i}
                                        type="button"
                                        onClick={() => setImagenAmpliada({ url: archivo.url, nombre: archivo.nombre })}
                                        className="w-full p-0 border-none bg-transparent cursor-zoom-in rounded-xl overflow-hidden block relative"
                                        aria-label={t('ver_imagen_completa', { nombre: archivo.nombre })}
                                    >
                                        <div className="relative w-full h-[400px] rounded-xl overflow-hidden">
                                            <Image
                                                src={archivo.url}
                                                alt={archivo.nombre || ''}
                                                fill
                                                className="object-cover hover:scale-105 transition-transform duration-300"
                                                loading="lazy"
                                            />
                                        </div>
                                    </button>
                                )
                            }
                            // RENDERIZADO DE VIDEO
                            if (archivo.tipo === 'video') {
                                return (
                                    <video
                                        key={i}
                                        src={archivo.url}
                                        controls
                                        className="w-full rounded-xl max-h-[400px] bg-black shadow-lg"
                                        aria-label={`${t('video')}: ${archivo.nombre}`}
                                    >
                                        {t('error_video')}
                                    </video>
                                )
                            }
                            // RENDERIZADO DE AUDIO
                            if (archivo.tipo === 'audio') {
                                return (
                                    <div key={i} className="rounded-xl p-4 shadow-inner" style={{ backgroundColor: 'var(--color-fondo-secundario)' }}>
                                        <p className="text-sm mb-2 font-medium" style={{ color: 'var(--color-texto)' }}>
                                            🎵 {archivo.nombre}
                                        </p>
                                        <audio
                                            src={archivo.url}
                                            controls
                                            className="w-full"
                                            aria-label={`${t('audio')}: ${archivo.nombre}`}
                                        >
                                            {t('error_audio')}
                                        </audio>
                                    </div>
                                )
                            }
                            return null
                        })}
                    </div>
                </div>
            )}

            {/* LIGHTBOX: Imagen ampliada a pantalla completa */}
            {imagenAmpliada && (
                <div
                    className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/90 animate-fade-in"
                    onClick={() => setImagenAmpliada(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Imagen ampliada: ${imagenAmpliada.nombre}`}
                >
                    {/* Botón cerrar lightbox */}
                    <button
                        onClick={() => setImagenAmpliada(null)}
                        className="absolute top-6 right-6 w-12 h-12 flex items-center justify-center rounded-full border-none cursor-pointer z-10 text-white font-bold text-xl bg-white/10 hover:bg-white/20 transition-colors"
                        aria-label={t('cerrar')}
                    >
                        ✕
                    </button>
                    {/* Contenedor de la imagen */}
                    <div className="relative w-full h-full max-w-5xl max-h-[85vh]">
                        <Image
                            src={imagenAmpliada.url}
                            alt={imagenAmpliada.nombre || ''}
                            fill
                            className="rounded-2xl object-contain shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                </div>
            )}

            {/* TRANSCRIPCIÓN: Solo visible si el video/audio tiene texto procesado */}
            {publicacion.transcripcion && (
                <div className="px-4 pb-2">
                    <button
                        onClick={() => setMostrarTranscripcion(!mostrarTranscripcion)}
                        className="flex items-center gap-2 text-sm px-4 py-2 rounded-xl transition-all cursor-pointer border-none font-medium hover:bg-white/5"
                        style={{
                            backgroundColor: 'var(--color-fondo-secundario)',
                            color: 'var(--color-texto-secundario)'
                        }}
                        aria-expanded={mostrarTranscripcion}
                        aria-controls="transcripcion-content"
                    >
                        <IconoTranscripcion className="w-4 h-4" />
                        {mostrarTranscripcion ? t('ocultar_transcripcion') : t('ver_transcripcion')}
                    </button>

                    {mostrarTranscripcion && (
                        <div
                            id="transcripcion-content"
                            className="mt-3 p-4 rounded-xl text-sm leading-relaxed border animate-slide-down"
                            style={{
                                backgroundColor: 'var(--color-fondo-secundario)',
                                color: 'var(--color-texto)',
                                borderColor: 'var(--color-borde)'
                            }}
                            role="region"
                            aria-label={t('transcripcion_label')}
                        >
                            {publicacion.transcripcion}
                        </div>
                    )}
                </div>
            )}

            {/* CONTADOR DE LIKES: Abre el modal con la lista de usuarios */}
            {numLikes > 0 && (
                <div className="px-4 py-1">
                    <button
                        onClick={abrirLikes}
                        className="text-xs m-0 cursor-pointer border-none bg-transparent p-0 transition-opacity hover:opacity-70 font-medium"
                        style={{ color: 'var(--color-texto-secundario)' }}
                        aria-label={t('lista_likes_label')}
                    >
                        {numLikes} {t('me_gusta')}
                    </button>
                </div>
            )}

            {/* MODAL DE LIKES: Lista completa de quienes han reaccionado */}
            {mostrarLikes && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
                    role="dialog"
                    aria-modal="true"
                    aria-label={t('lista_likes_label')}
                    onClick={(e) => { if (e.target === e.currentTarget) setMostrarLikes(false) }}
                >
                    <div
                        className="w-full max-w-sm rounded-3xl p-5 shadow-2xl animate-scale-in"
                        style={{ backgroundColor: 'var(--color-superficie)', maxHeight: '70vh', overflowY: 'auto' }}
                    >
                        <div className="flex items-center justify-between mb-5">
                            <h2 className="font-bold text-lg m-0" style={{ color: 'var(--color-texto)' }}>{t('me_gusta')}</h2>
                            <button
                                onClick={() => setMostrarLikes(false)}
                                className="w-10 h-10 flex items-center justify-center rounded-xl border-none cursor-pointer bg-white/5 hover:bg-white/10 transition-colors"
                                style={{ color: 'var(--color-texto)' }}
                                aria-label={t('cerrar')}
                            >
                                ✕
                            </button>
                        </div>
                        {cargandoLikes ? (
                            <div className="flex justify-center py-8">
                                <div className="w-8 h-8 border-4 border-current border-t-transparent rounded-full animate-spin" style={{ color: '#1A56DB' }} />
                            </div>
                        ) : listaLikes.length === 0 ? (
                            <p className="text-sm text-center py-6 opacity-60" style={{ color: 'var(--color-texto-secundario)' }}>{t('sin_likes')}</p>
                        ) : (
                            <ul className="space-y-2 list-none p-0 m-0">
                                {listaLikes.map((u) => (
                                    <li key={u._id}>
                                        <Link
                                            href={`/perfil/${u._id}`}
                                            onClick={() => setMostrarLikes(false)}
                                            className="flex items-center gap-4 py-2 px-3 rounded-2xl hover:bg-white/5 transition-colors no-underline"
                                            style={{ color: 'inherit' }}
                                        >
                                            <Avatar
                                                src={u.avatar}
                                                alt={u.nombre}
                                                className="w-10 h-10 rounded-full border border-white/10"
                                            />
                                            <span className="text-sm font-semibold" style={{ color: 'var(--color-texto)' }}>{u.nombre}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}

            {/* BARRA DE ACCIONES PRINCIPALES */}
            <div className="px-4 py-2 border-t border-b flex items-center justify-between gap-1" style={{ borderColor: 'var(--color-borde)' }}>
                {/* ACCIÓN: DAR LIKE (Corazón) */}
                <button
                    onClick={handleLike}
                    disabled={esBloqueadoMod}
                    className="btn-social flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-sm font-bold transition-all border-none cursor-pointer disabled:opacity-30"
                    style={{
                        backgroundColor: liked ? '#E11D48' : 'transparent',
                        color: liked ? '#fff' : '#E11D48',
                        filter: liked ? 'drop-shadow(0 4px 6px #E11D4840)' : 'none',
                    }}
                    aria-label={liked ? t('quitar_like') : t('me_gusta')}
                    aria-pressed={liked}
                >
                    <IconoCorazon className="w-5 h-5" lleno={liked} />
                    <span className="hidden md:inline">{t('me_gusta')}</span>
                </button>

                {/* ACCIÓN: COMENTAR (Icono de mensaje) */}
                <button
                    onClick={() => setMostrarComentarios(true)}
                    className="btn-social flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-sm font-bold transition-all border-none cursor-pointer hover:bg-[#4F46E510]"
                    style={{ color: '#4F46E5' }}
                    title={esBloqueadoMod ? t('mensaje_bloqueado_mod') : t('comentar')}
                    aria-label={`${t('comentar')} (${publicacion.numComentarios || 0})`}
                >
                    <IconoComentar className="w-5 h-5" />
                    <span className="hidden md:inline">{t('comentar')}</span>
                    {publicacion.numComentarios > 0 && (
                        <span className="text-xs bg-[#4F46E520] px-2 py-0.5 rounded-full ml-1">
                            {publicacion.numComentarios}
                        </span>
                    )}
                </button>

                {/* ACCIÓN: COMPARTIR (Icono de envío) */}
                <button
                    onClick={() => setMostrarCompartir(true)}
                    disabled={esBloqueadoMod}
                    className="btn-social flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-sm font-bold transition-all border-none cursor-pointer hover:bg-[#7C3AED10] disabled:opacity-30"
                    style={{ color: '#7C3AED' }}
                    aria-label={t('compartir')}
                >
                    <IconoCompartir className="w-5 h-5" />
                    <span className="hidden md:inline">{t('compartir')}</span>
                </button>

                {/* ACCIÓN: GUARDAR (Icono de marcador) */}
                <button
                    onClick={handleGuardar}
                    disabled={esBloqueadoMod}
                    className="btn-social flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-sm font-bold transition-all border-none cursor-pointer disabled:opacity-30"
                    style={{
                        backgroundColor: guardado ? '#0D9488' : 'transparent',
                        color: guardado ? '#fff' : '#0D9488',
                    }}
                    aria-label={guardado ? t('quitar_guardado') : t('guardar')}
                    aria-pressed={guardado}
                >
                    <IconoGuardar className="w-5 h-5" lleno={guardado} />
                    <span className="hidden md:inline">{t('guardar')}</span>
                </button>
            </div>

            {/* PREVIEW DE COMENTARIOS: Muestra los 2 últimos antes de abrir el modal */}
            {comentariosPreviewLocal.filter(c => !c.padre).length > 0 && (
                <div className="px-4 py-4 space-y-3">
                    {comentariosPreviewLocal.filter(c => !c.padre).map((com) => (
                        <div key={com._id} className="flex items-start gap-3 group relative">
                            <Link
                                href={com.autor?._id ? `/perfil/${com.autor._id}` : '#'}
                                className="flex-shrink-0"
                            >
                                <Avatar
                                    src={com.autor?.avatar}
                                    alt=""
                                    className="w-8 h-8 rounded-full border border-white/10"
                                />
                            </Link>
                            <div className="min-w-0 flex-1 bg-white/5 p-2 px-3 rounded-2xl border border-white/5">
                                <Link
                                    href={com.autor?._id ? `/perfil/${com.autor._id}` : '#'}
                                    className="font-bold text-xs no-underline hover:underline block mb-0.5"
                                    style={{ color: 'var(--color-texto)' }}
                                >
                                    {com.autor?.nombre}
                                </Link>
                                <span className="text-xs leading-relaxed" style={{ color: 'var(--color-texto-secundario)' }}>
                                    {com.texto}
                                </span>
                            </div>

                            {/* ELIMINAR COMENTARIO: Solo para moderadores sobre comentarios ajenos */}
                            {puedeGestionar && (
                                <button
                                    onClick={async () => {
                                        if (!confirm(t('confirmar_eliminar_comentario'))) return
                                        try {
                                            const res = await fetch(`/api/mod/comentarios/${com._id}`, {
                                                method: 'DELETE',
                                                headers: { 'Authorization': `Bearer ${token}` },
                                            })
                                            if (res.ok) {
                                                setComentariosPreviewLocal(prev => prev.filter(c => c._id !== com._id))
                                            }
                                        } catch (err) {
                                            console.error('Error al eliminar comentario:', err)
                                        }
                                    }}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-xl flex items-center justify-center border-none cursor-pointer bg-red-500/10 text-red-500 absolute -right-2 -top-2 scale-75"
                                    title={t('mod_eliminar_comentario')}
                                >
                                    🗑️
                                </button>
                            )}
                        </div>
                    ))}

                    {/* Botón para ver todos los comentarios en el modal */}
                    {publicacion.numComentarios > 2 && (
                        <button
                            onClick={() => setMostrarComentarios(true)}
                            className="text-xs font-bold mt-1 cursor-pointer border-none bg-transparent opacity-60 hover:opacity-100 transition-opacity"
                            style={{ color: 'var(--color-texto-secundario)' }}
                            aria-label={`${t('ver_comentarios', { num: publicacion.numComentarios })}`}
                        >
                            {t('ver_comentarios_total', { num: publicacion.numComentarios })}
                        </button>
                    )}
                </div>
            )}

            {/* CAMPO DE COMENTARIO RÁPIDO: Permite comentar sin abrir el modal */}
            {usuario && (
                <form onSubmit={handleComentar} className="px-4 py-4 border-t flex items-center gap-3 bg-white/5" style={{ borderColor: 'var(--color-borde)' }}>
                    <Avatar
                        src={usuario.avatar}
                        alt=""
                        className="w-10 h-10 rounded-full border border-white/10"
                    />
                    <div className="flex-1 relative">
                        <input
                            type="text"
                            className="w-full h-11 px-4 pr-12 rounded-2xl border outline-none text-sm transition-all focus:ring-2 focus:ring-sorvired-500/50"
                            style={{
                                backgroundColor: 'var(--color-fondo-secundario)',
                                color: 'var(--color-texto)',
                                borderColor: 'var(--color-borde)'
                            }}
                            placeholder={esBloqueadoMod ? t('mensaje_bloqueado_mod') : (bloqueadoAcciones ? t('espera', { segundos: cooldownAcciones }) : t('escribe_comentario'))}
                            value={nuevoComentario}
                            onChange={(e) => setNuevoComentario(e.target.value)}
                            maxLength={500}
                            disabled={bloqueadoAcciones || esBloqueadoMod}
                        />
                        <button
                            type="submit"
                            disabled={!nuevoComentario.trim() || bloqueadoAcciones || esBloqueadoMod}
                            className="absolute right-2 top-1.5 w-8 h-8 rounded-xl flex items-center justify-center border-none transition-all disabled:opacity-0 bg-sorvired-500 text-white cursor-pointer hover:bg-sorvired-600 active:scale-90"
                            aria-label={t('enviar')}
                        >
                            <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path d="M3.105 2.289a.75.75 0 0 0-.826.95l1.414 4.925L10.29 10l-6.597 1.836-1.414 4.925a.75.75 0 0 0 .826.95 44.896 44.896 0 0 0 12.888-5.385.75.75 0 0 0 0-1.252 44.89 44.89 0 0 0-12.888-5.385Z" /></svg>
                        </button>
                    </div>
                </form>
            )}

            {/* Modal Compartir */}
            {mostrarCompartir && (
                <PopupCompartirInline
                    publicacionId={publicacion._id}
                    onCerrar={() => setMostrarCompartir(false)}
                />
            )}

            {/* Modal Comentarios */}
            {mostrarComentarios && (
                <PopupComentariosInline
                    publicacionId={publicacion._id}
                    publicacionAutorId={publicacion.autor?._id}
                    onCerrar={() => setMostrarComentarios(false)}
                    onActualizar={onActualizar}
                    onEliminarComentario={(id) => setComentariosPreviewLocal(prev => prev.filter(c => c._id !== id))}
                />
            )}

            {/* Confirmación eliminar publicación (mod / autor) */}
            {confirmarEliminarPub && (
                <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={t('confirmar_eliminacion_titulo')}>
                    <div className="absolute inset-0 bg-black/60 animate-fade-in" onClick={() => setConfirmarEliminarPub(false)} />
                    <div className="relative rounded-2xl shadow-2xl p-6 w-full max-w-sm animate-scale-in" style={{ backgroundColor: 'var(--color-superficie)' }}>
                        <h3 className="font-bold text-lg m-0 mb-2" style={{ color: 'var(--color-texto)' }}>{esMod ? t('eliminar_por_mod') : t('eliminar_publicacion')}</h3>
                        <p className="text-sm m-0 mb-4" style={{ color: 'var(--color-texto-secundario)' }}>{t('not_undoable')}</p>
                        <div className="flex gap-2 justify-end">
                            <button
                                onClick={() => setConfirmarEliminarPub(false)}
                                className="px-4 py-2 rounded-xl text-sm font-medium cursor-pointer border transition-colors"
                                style={{ backgroundColor: 'transparent', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                            >
                                {t('cancelar')}
                            </button>
                            <button
                                onClick={() => { setConfirmarEliminarPub(false); modEliminarPublicacion() }}
                                className="px-4 py-2 rounded-xl text-sm font-medium cursor-pointer border-none text-white"
                                style={{ backgroundColor: '#DC2626' }}
                            >
                                {t('si_eliminar_simple')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Editar Transcripción (popup) */}
            {modEditandoTranscripcion && (
                <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={t('editar_transcripcion')}>
                    <div className="absolute inset-0 bg-black/60 animate-fade-in" onClick={() => setModEditandoTranscripcion(false)} />
                    <div className="relative rounded-2xl shadow-2xl p-6 w-full max-w-lg animate-scale-in flex flex-col gap-4" style={{ backgroundColor: 'var(--color-superficie)' }}>
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-lg m-0" style={{ color: 'var(--color-texto)' }}>{t('editar_transcripcion')}</h3>
                            <button
                                onClick={() => setModEditandoTranscripcion(false)}
                                className="w-8 h-8 flex items-center justify-center rounded-full border-none cursor-pointer text-sm"
                                style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto)' }}
                            >✕</button>
                        </div>
                        <textarea
                            value={modTranscripcion}
                            onChange={e => setModTranscripcion(e.target.value)}
                            rows={8}
                            className="w-full p-4 rounded-xl text-sm border outline-none resize-none"
                            style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                            placeholder={t('escribe_transcripcion')}
                        />
                        <div className="flex gap-2 justify-end">
                            <button
                                onClick={() => setModEditandoTranscripcion(false)}
                                className="px-4 py-2 rounded-xl text-sm font-medium cursor-pointer border"
                                style={{ backgroundColor: 'transparent', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                            >{t('cancelar')}</button>
                            <button
                                onClick={modGuardarTranscripcion}
                                disabled={modGuardando}
                                className="px-4 py-2 rounded-xl text-sm font-medium text-white cursor-pointer border-none disabled:opacity-50"
                                style={{ backgroundColor: '#1A56DB' }}
                            >{modGuardando ? t('guardando') : t('guardar')}</button>
                        </div>
                    </div>
                </div>
            )}
        </article>
    )
}

// ===== POPUP COMPARTIR (inline) =====
function PopupCompartirInline({ publicacionId, onCerrar }) {
    const { t } = useLanguage()
    const [mutuos, setMutuos] = useState([])
    const [filtro, setFiltro] = useState('')
    const [enviando, setEnviando] = useState({})
    const token = typeof window !== 'undefined' ? (localStorage.getItem('token') || sessionStorage.getItem('token')) : null
    const { bloqueado: bloqueadoSpam, segundos: cooldownSpam, verificarRespuesta } = useSpamCooldown(60)

    useState(() => {
        const cargar = async () => {
            try {
                const res = await fetch('/api/seguimiento/mutuos', {
                    headers: { 'Authorization': `Bearer ${token}` },
                })
                const data = await res.json()
                if (Array.isArray(data)) setMutuos(data)
            } catch (err) {
                console.error('Error al cargar mutuos:', err)
            }
        }
        cargar()
    }, [])

    const compartirCon = async (userId) => {
        setEnviando(prev => ({ ...prev, [userId]: true }))
        try {
            const res = await fetch(`/api/publicaciones/${publicacionId}/compartir`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({ destinatarios: [userId] }),
            })
            if (verificarRespuesta(res)) {
                setEnviando(prev => ({ ...prev, [userId]: false }))
                return
            }
            setEnviando(prev => ({ ...prev, [userId]: 'enviado' }))
        } catch (err) {
            console.error('Error al compartir:', err)
            setEnviando(prev => ({ ...prev, [userId]: false }))
        }
    }

    const mutuosFiltrados = mutuos.filter(m =>
        m.nombre.toLowerCase().includes(filtro.toLowerCase())
    )

    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4" role="dialog" aria-label={t('compartir')}>
            <div className="absolute inset-0 bg-black/60 animate-fade-in" onClick={onCerrar} />
            <div
                className="relative w-full max-w-md rounded-2xl shadow-2xl animate-scale-in max-h-[80vh] flex flex-col"
                style={{ backgroundColor: 'var(--color-superficie)' }}
            >
                <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--color-borde)' }}>
                    <h3 className="font-semibold text-lg m-0" style={{ color: 'var(--color-texto)' }}>{t('compartir')}</h3>
                    <button
                        onClick={onCerrar}
                        className="min-w-touch min-h-touch flex items-center justify-center rounded-xl cursor-pointer border-none"
                        style={{ backgroundColor: 'transparent', color: 'var(--color-texto-secundario)' }}
                        aria-label={t('cerrar')}
                    >
                        ✕
                    </button>
                </div>

                <div className="p-4">
                    <input
                        type="search"
                        className="w-full h-11 px-4 rounded-xl border outline-none text-sm"
                        style={{
                            backgroundColor: 'var(--color-fondo-secundario)',
                            color: 'var(--color-texto)',
                            borderColor: 'var(--color-borde)'
                        }}
                        placeholder={t('buscar_seguidores')}
                        value={filtro}
                        onChange={(e) => setFiltro(e.target.value)}
                        aria-label={t('buscar_seguidores')}
                    />
                </div>

                <div className="flex-1 overflow-y-auto px-4 pb-4">
                    {bloqueadoSpam && (
                        <div className="bg-red-600 text-white text-[10px] py-1 px-3 rounded-full mx-auto w-fit animate-bounce mb-2">
                            {t('no_spam', { segundos: cooldownSpam })}
                        </div>
                    )}
                    {mutuosFiltrados.length === 0 ? (
                        <p className="text-center text-sm py-8" style={{ color: 'var(--color-texto-secundario)' }}>
                            {t('no_seguidores_mutuos')}
                        </p>
                    ) : (
                        <ul className="list-none m-0 p-0 flex flex-col gap-2">
                            {mutuosFiltrados.map(mutuo => (
                                <li key={mutuo._id} className="flex items-center gap-3 p-2 rounded-xl" style={{ backgroundColor: 'var(--color-fondo-secundario)' }}>
                                    <Avatar
                                        src={mutuo.avatar}
                                        alt=""
                                        className="w-10 h-10 rounded-full object-cover"
                                    />
                                    <span className="flex-1 font-medium text-sm" style={{ color: 'var(--color-texto)' }}>
                                        {mutuo.nombre}
                                    </span>
                                    <button
                                        onClick={() => compartirCon(mutuo._id)}
                                        disabled={enviando[mutuo._id] === 'enviado' || enviando[mutuo._id] === true}
                                        className={`px-4 py-2 rounded-xl text-sm font-medium cursor-pointer border-none transition-all ${enviando[mutuo._id] === 'enviado'
                                            ? 'bg-exito-500 text-white'
                                            : 'bg-sorvired-500 text-white hover:bg-sorvired-600'
                                            } disabled:opacity-60 disabled:cursor-not-allowed`}
                                    >
                                        {enviando[mutuo._id] === 'enviado' ? `✓ ${t('enviado')}` : enviando[mutuo._id] === true ? t('enviando') : t('enviar')}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    )
}

// ===== POPUP COMENTARIOS (inline) =====
/**
 * MODAL COMPLETO DE COMENTARIOS
 * Soporta hilos de respuestas (anidación de 1 nivel), archivos adjuntos (imagen, video, audio),
 * y permisos de moderación jerárquicos.
 */
function PopupComentariosInline({ publicacionId, publicacionAutorId, onCerrar, onActualizar, onEliminarComentario }) {
    const { usuario } = useUser()
    // Verificamos si el usuario actual está restringido por un moderador
    const esBloqueadoModYo = usuario && usuario.bloqueadoMod && !(usuario.rols?.includes('mod') || usuario.rols?.includes('admin') || usuario.rols?.includes('creador'))
    const { t } = useLanguage()

    // Estados para la gestión de comentarios y UI
    const [comentarios, setComentarios] = useState([])
    const [cargando, setCargando] = useState(true)
    const [nuevoComentario, setNuevoComentario] = useState('')
    const [respuestas, setRespuestas] = useState({}) // Controla qué cajas de respuesta están abiertas
    const [respuestasDesplegadas, setRespuestasDesplegadas] = useState({}) // Controla qué hilos de respuestas son visibles
    const [archivosComentario, setArchivosComentario] = useState([]) // Archivos adjuntos para un nuevo comentario raíz
    const [imagenAmpliadaComentario, setImagenAmpliadaComentario] = useState(null) // Lightbox para imágenes en comentarios

    const { bloqueado: bloqueadoSpam, segundos: cooldownSpam, verificarRespuesta } = useSpamCooldown(60)
    const token = typeof window !== 'undefined' ? (localStorage.getItem('token') || sessionStorage.getItem('token')) : null

    // Cargar todos los comentarios de la publicación al abrir el modal
    useEffect(() => {
        const cargar = async () => {
            try {
                const res = await fetch(`/api/comentarios/${publicacionId}?limite=50`)
                const data = await res.json()
                // Invertimos el orden para mostrar los más recientes
                setComentarios((data.comentarios || []).reverse())
            } catch (err) {
                console.error('Error al cargar comentarios:', err)
            } finally {
                setCargando(false)
            }
        }
        cargar()
    }, [publicacionId])

    /**
     * Helper para identificar si un comentario es una respuesta a otro.
     */
    const tienePadre = (c) => {
        if (!c.padre) return false
        if (typeof c.padre === 'string') return true
        if (typeof c.padre === 'object' && c.padre._id) return true
        return false
    }

    // Clasificamos los comentarios en "Raíz" (principales) y un mapa de "Respuestas" por ID de padre
    const comentariosRaiz = comentarios.filter(c => !tienePadre(c))
    const respuestasMap = comentarios.reduce((acc, c) => {
        if (tienePadre(c)) {
            const padreId = c.padre._id || c.padre
            if (!acc[padreId]) acc[padreId] = []
            acc[padreId].push(c)
        }
        return acc
    }, {})

    /**
     * Enviar un nuevo comentario principal (Raíz).
     */
    const handleEnviar = async (e) => {
        e.preventDefault()
        if (!nuevoComentario.trim() && archivosComentario.length === 0) return
        try {
            const formData = new FormData()
            if (nuevoComentario.trim()) formData.append('texto', nuevoComentario.trim())
            // Adjuntamos archivos si los hay
            archivosComentario.forEach(arc => formData.append('archivos', arc.file))

            const res = await fetch(`/api/comentarios/${publicacionId}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData,
            })

            if (verificarRespuesta(res)) return

            const nuevo = await res.json()
            setComentarios(prev => [...prev, nuevo])
            setNuevoComentario('')
            setArchivosComentario([])

            // Scroll suave automático hacia el nuevo comentario
            setTimeout(() => {
                const el = document.getElementById(`com-${nuevo._id}`)
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            }, 50)
        } catch (err) {
            console.error('Error al enviar comentario:', err)
        }
    }

    /**
     * Enviar una respuesta a un comentario existente.
     */
    const handleEnviarRespuesta = async (e, padreId) => {
        e.preventDefault()
        const estado = respuestas[padreId] || {}
        if (!estado.texto?.trim() && !(estado.archivos?.length > 0)) return
        try {
            const formData = new FormData()
            if (estado.texto?.trim()) formData.append('texto', estado.texto.trim())
            formData.append('padre', padreId)
                ; (estado.archivos || []).forEach(arc => formData.append('archivos', arc.file))

            const res = await fetch(`/api/comentarios/${publicacionId}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData,
            })

            if (verificarRespuesta(res)) return

            const nuevo = await res.json()
            setComentarios(prev => [...prev, nuevo])
            // Cerramos la caja de respuesta tras el éxito
            setRespuestas(prev => ({ ...prev, [padreId]: { abierto: false, texto: '', archivos: [] } }))
            setRespuestasDesplegadas(prev => ({ ...prev, [padreId]: true }))

            setTimeout(() => {
                const el = document.getElementById(`com-${nuevo._id}`)
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            }, 50)
        } catch (err) {
            console.error('Error al enviar respuesta:', err)
        }
    }

    /**
     * Eliminar un comentario propio o del propio post.
     */
    const handleEliminar = async (comentarioId) => {
        try {
            const res = await fetch(`/api/comentarios/${comentarioId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
            })
            if (res.ok) {
                setComentarios(prev => prev.filter(c => c._id !== comentarioId))
                if (onEliminarComentario) onEliminarComentario(comentarioId)
            }
        } catch (err) {
            console.error('Error al eliminar comentario:', err)
        }
    }

    /**
     * Eliminar un comentario ajeno mediante herramientas de moderación.
     */
    const handleEliminarMod = async (comentarioId) => {
        try {
            const res = await fetch(`/api/mod/comentarios/${comentarioId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
            })
            if (res.ok) {
                setComentarios(prev => prev.filter(c => c._id !== comentarioId))
                if (onEliminarComentario) onEliminarComentario(comentarioId)
            }
        } catch (err) {
            console.error('Error al eliminar comentario (mod):', err)
        }
    }

    /**
     * Determina si el usuario logueado tiene permiso para borrar un comentario específico.
     */
    const puedeEliminar = (com) => {
        if (!usuario || esBloqueadoModYo) return false

        const esAutorCom = com.autor?._id === usuario._id
        const esAutorPost = publicacionAutorId === usuario._id

        // Permiso directo por autoría
        if (esAutorCom || esAutorPost) return true

        const esMod = usuario.rols && (usuario.rols.includes('mod') || usuario.rols.includes('admin') || usuario.rols.includes('creador'))
        if (!esMod) return false

        // Lógica de jerarquía: solo borrar si tu rol es superior al del autor del comentario
        const nivelYo = nivelRolLocal(usuario?.rols || [])
        const nivelAutor = nivelRolLocal(com.autor?.rols || [])

        return nivelYo > nivelAutor
    }

    /**
     * Renderiza el botón de borrado (normal o de moderador) si corresponde.
     */
    const renderEliminarBtn = (com) => {
        if (!puedeEliminar(com)) return null
        const esMod = usuario?.rols && (usuario.rols.includes('mod') || usuario.rols.includes('admin') || usuario.rols.includes('creador'))
        const esPropioODueno = com.autor?._id === usuario?._id || publicacionAutorId === usuario?._id
        return (
            <button
                onClick={() => esMod && !esPropioODueno ? handleEliminarMod(com._id) : handleEliminar(com._id)}
                className="flex items-center justify-center w-6 h-6 rounded-lg border-none cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ backgroundColor: 'transparent', color: '#DC2626' }}
                aria-label={t('eliminar_comentario')}
                title={t('eliminar_comentario')}
            >
                {/* Icono de papelera */}
                <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4" aria-hidden="true">
                    <path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 101.5.06l.3-7.5z" clipRule="evenodd" />
                </svg>
            </button>
        )
    }

    /**
     * Componente interno para renderizar un único comentario con sus datos y multimedia.
     */
    const renderComentario = (com, esRespuesta = false) => (
        <div key={com._id} id={`com-${com._id}`} className="flex items-start gap-3 group">
            <Link href={com.autor?._id ? `/perfil/${com.autor._id}` : '#'} className="flex-shrink-0 mt-0.5">
                <Avatar
                    src={com.autor?.avatar}
                    alt=""
                    className={`${esRespuesta ? 'w-7 h-7' : 'w-9 h-9'} rounded-full object-cover`}
                />
            </Link>
            <div className="min-w-0 flex-1 p-3 rounded-xl" style={{ backgroundColor: 'var(--color-fondo-secundario)' }}>
                <div className="flex items-baseline gap-2 mb-1">
                    <Link href={com.autor?._id ? `/perfil/${com.autor._id}` : '#'} className="font-semibold text-sm hover:underline" style={{ color: 'var(--color-texto)' }}>
                        {com.autor?.nombre}
                    </Link>
                    <time className="text-xs" style={{ color: 'var(--color-texto-secundario)' }}>
                        {tiempoRelativo(com.createdAt, t)}
                    </time>
                    <div className="ml-auto flex items-center gap-1">{renderEliminarBtn(com)}</div>
                </div>
                {com.texto && <p className="text-sm m-0 break-words" style={{ color: 'var(--color-texto)' }}>{com.texto}</p>}

                {/* Renderizado de multimedia adjunta */}
                {com.archivos && com.archivos.length > 0 && (
                    <div className="mt-2 flex flex-col gap-2">
                        {com.archivos.map((arc, i) => {
                            if (arc.tipo === 'imagen') return (
                                <button
                                    key={i}
                                    type="button"
                                    onClick={() => setImagenAmpliadaComentario({ url: arc.url, nombre: arc.nombre || '' })}
                                    className="w-full p-0 border-none bg-transparent cursor-zoom-in block"
                                    aria-label={t('ver_imagen_completa', { nombre: arc.nombre || '' })}
                                >
                                    <div className="relative w-full h-56 rounded-lg overflow-hidden">
                                        <Image
                                            src={arc.url}
                                            alt={arc.nombre || t('imagen')}
                                            fill
                                            className="object-cover hover:opacity-90 transition-opacity"
                                            loading="lazy"
                                        />
                                    </div>
                                </button>
                            )
                            if (arc.tipo === 'video') return (
                                <video key={i} src={arc.url} controls className="max-w-full rounded-lg max-h-56" />
                            )
                            if (arc.tipo === 'audio') return (
                                <div key={i} className="rounded-lg p-2" style={{ backgroundColor: 'var(--color-superficie)' }}>
                                    <p className="text-xs mb-1 font-medium" style={{ color: 'var(--color-texto-secundario)' }}>{arc.nombre}</p>
                                    <audio src={arc.url} controls className="w-full" />
                                </div>
                            )
                            return null
                        })}
                    </div>
                )}
            </div>
        </div>
    )

    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4" role="dialog" aria-label={t('comentar')}>
            <div className="absolute inset-0 bg-black/60 animate-fade-in" onClick={onCerrar} />
            <div className="relative w-full max-w-lg rounded-2xl shadow-2xl animate-scale-in max-h-[80vh] flex flex-col" style={{ backgroundColor: 'var(--color-superficie)' }}>

                {/* LIGHTBOX INTERNO */}
                {imagenAmpliadaComentario && (
                    <div
                        className="fixed inset-0 z-[2000] flex items-center justify-center p-4"
                        style={{ backgroundColor: 'rgba(0,0,0,0.92)' }}
                        onClick={() => setImagenAmpliadaComentario(null)}
                        role="dialog"
                        aria-modal="true"
                    >
                        <button
                            onClick={() => setImagenAmpliadaComentario(null)}
                            className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full border-none cursor-pointer z-10 text-white font-bold text-lg"
                            style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}
                            aria-label={t('cerrar')}
                        >
                            ✕
                        </button>
                        <div className="relative w-full h-full max-w-full max-h-[90vh]">
                            <Image
                                src={imagenAmpliadaComentario.url}
                                alt={imagenAmpliadaComentario.nombre || ''}
                                fill
                                className="rounded-2xl object-contain"
                                style={{ boxShadow: '0 25px 60px rgba(0,0,0,0.8)' }}
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                    </div>
                )}

                {/* Cabecera del modal */}
                <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--color-borde)' }}>
                    <h3 className="font-semibold text-lg m-0" style={{ color: 'var(--color-texto)' }}>{t('comentar')}</h3>
                    <button onClick={onCerrar} className="min-w-touch min-h-touch flex items-center justify-center rounded-xl cursor-pointer border-none" style={{ backgroundColor: 'transparent', color: 'var(--color-texto-secundario)' }} aria-label={t('cerrar')}>
                        ✕
                    </button>
                </div>

                {/* LISTADO DE COMENTARIOS */}
                <div className="flex-1 overflow-y-auto p-4">
                    {bloqueadoSpam && (
                        <div className="sticky top-0 z-10 mx-auto mb-4 w-fit animate-bounce rounded-full bg-red-600 px-4 py-1.5 text-xs font-bold text-white shadow-lg">
                            {t('no_spam', { segundos: cooldownSpam })}
                        </div>
                    )}
                    {cargando ? (
                        <p className="text-center py-8" style={{ color: 'var(--color-texto-secundario)' }}>{t('cargando')}</p>
                    ) : comentariosRaiz.length === 0 ? (
                        <p className="text-center py-8" style={{ color: 'var(--color-texto-secundario)' }}>{t('no_comentarios')}</p>
                    ) : (
                        <ul className="list-none m-0 p-0 flex flex-col gap-4">
                            {comentariosRaiz.map((com) => {
                                const hijos = respuestasMap[com._id] || []
                                const estadoResp = respuestas[com._id] || {}
                                const desplegado = respuestasDesplegadas[com._id]
                                return (
                                    <li key={com._id} className="flex flex-col gap-1">
                                        {/* Comentario principal */}
                                        {renderComentario(com, false)}

                                        {/* Botón Responder */}
                                        {usuario && !esBloqueadoModYo && !estadoResp.abierto && (
                                            <button
                                                onClick={() => setRespuestas(prev => ({ ...prev, [com._id]: { abierto: true, texto: prev[com._id]?.texto || '' } }))}
                                                className="self-start ml-12 text-xs font-medium border-none bg-transparent cursor-pointer mt-0.5 hover:underline"
                                                style={{ color: 'var(--color-texto-secundario)' }}
                                            >
                                                {t('responder')}
                                            </button>
                                        )}

                                        {/* FORMULARIO DE RESPUESTA */}
                                        {usuario && estadoResp.abierto && (
                                            <form
                                                onSubmit={(e) => handleEnviarRespuesta(e, com._id)}
                                                className="ml-12 flex flex-col gap-2 p-3 rounded-xl border mt-2"
                                                style={{ backgroundColor: 'var(--color-fondo-secundario)', borderColor: 'var(--color-borde)', borderLeft: '3px solid #1A56DB' }}
                                            >
                                                <p className="text-[11px] font-semibold m-0" style={{ color: '#1A56DB' }}>
                                                    {t('respondiendo_a')} {com.autor?.nombre}
                                                </p>
                                                <div className="flex items-center gap-2">
                                                    <Avatar src={usuario?.avatar} alt="" className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
                                                    <input
                                                        type="text"
                                                        autoFocus
                                                        className="flex-1 h-9 px-3 rounded-xl border outline-none text-sm"
                                                        style={{ backgroundColor: 'var(--color-superficie)', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                                                        placeholder={bloqueadoSpam ? t('espera', { segundos: cooldownSpam }) : t('escribe_comentario')}
                                                        value={estadoResp.texto || ''}
                                                        onChange={(e) => setRespuestas(prev => ({ ...prev, [com._id]: { ...prev[com._id], texto: e.target.value } }))}
                                                        maxLength={500}
                                                        disabled={bloqueadoSpam}
                                                    />
                                                    <label className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg cursor-pointer border" style={{ backgroundColor: 'var(--color-superficie)', borderColor: 'var(--color-borde)', color: 'var(--color-texto-secundario)' }} title={t('adjuntar_archivo')}>
                                                        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M15.621 4.379a3 3 0 00-4.242 0l-7 7a3 3 0 004.241 4.243h.001l.497-.5a.75.75 0 011.064 1.057l-.498.501-.002.002a4.5 4.5 0 01-6.364-6.364l7-7a4.5 4.5 0 016.368 6.36l-3.455 3.553A2.625 2.625 0 119.52 9.52l3.45-3.451a.75.75 0 111.061 1.06l-3.45 3.451a1.125 1.125 0 001.587 1.595l3.454-3.553a3 3 0 000-4.242z" clipRule="evenodd" /></svg>
                                                        <input type="file" className="hidden" accept="image/*,video/*,audio/*" multiple onChange={(e) => {
                                                            const nuevos = Array.from(e.target.files).slice(0, 4).map(f => ({ file: f, preview: URL.createObjectURL(f), tipo: f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : 'imagen' }))
                                                            setRespuestas(prev => ({ ...prev, [com._id]: { ...prev[com._id], archivos: [...(prev[com._id]?.archivos || []), ...nuevos].slice(0, 4) } }))
                                                            e.target.value = ''
                                                        }} />
                                                    </label>
                                                    <button type="submit" disabled={(!estadoResp.texto?.trim() && !(estadoResp.archivos?.length > 0)) || bloqueadoSpam} className="btn-accesible btn-primario text-sm disabled:opacity-40 disabled:cursor-not-allowed">
                                                        {bloqueadoSpam ? `${cooldownSpam}s` : t('enviar')}
                                                    </button>
                                                    <button type="button" onClick={() => setRespuestas(prev => ({ ...prev, [com._id]: { abierto: false, texto: '', archivos: [] } }))} className="h-8 px-3 rounded-xl border-none cursor-pointer text-sm font-medium" style={{ backgroundColor: 'var(--color-borde)', color: 'var(--color-texto-secundario)' }}>
                                                        {t('cancelar')}
                                                    </button>
                                                </div>
                                            </form>
                                        )}

                                        {/* HILO DE RESPUESTAS */}
                                        {hijos.length > 0 && (
                                            <div className="ml-12 mt-1">
                                                <button
                                                    onClick={() => setRespuestasDesplegadas(prev => ({ ...prev, [com._id]: !prev[com._id] }))}
                                                    className="text-xs font-semibold border-none bg-transparent cursor-pointer hover:underline"
                                                    style={{ color: '#1A56DB' }}
                                                >
                                                    {desplegado ? t('ocultar_respuestas') : `${t('ver_respuestas')} (${hijos.length})`}
                                                </button>
                                                {desplegado && (
                                                    <ul className="list-none m-0 p-0 mt-2 flex flex-col gap-3 border-l-2 pl-3" style={{ borderColor: 'var(--color-borde)' }}>
                                                        {hijos.map(hijo => (
                                                            <li key={hijo._id}>{renderComentario(hijo, true)}</li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>
                                        )}
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </div>

                {/* AREA DE ENTRADA RAÍZ */}
                {usuario && (
                    <form onSubmit={handleEnviar} className="p-4 border-t flex flex-col gap-2" style={{ borderColor: 'var(--color-borde)' }}>
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                className="flex-1 h-11 px-4 rounded-xl border outline-none text-sm disabled:opacity-50"
                                style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                                placeholder={esBloqueadoModYo ? t('mensaje_bloqueado_mod') : (bloqueadoSpam ? t('espera', { segundos: cooldownSpam }) : t('escribe_comentario'))}
                                value={nuevoComentario}
                                onChange={(e) => setNuevoComentario(e.target.value)}
                                maxLength={500}
                                disabled={bloqueadoSpam || esBloqueadoModYo}
                            />
                            {!esBloqueadoModYo && (
                                <label className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-xl cursor-pointer border hover:bg-white/5 transition-colors" style={{ backgroundColor: 'var(--color-fondo-secundario)', borderColor: 'var(--color-borde)', color: 'var(--color-texto-secundario)' }} title={t('adjuntar_archivo')}>
                                    <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M15.621 4.379a3 3 0 00-4.242 0l-7 7a3 3 0 004.241 4.243h.001l.497-.5a.75.75 0 011.064 1.057l-.498.501-.002.002a4.5 4.5 0 01-6.364-6.364l7-7a4.5 4.5 0 016.368 6.36l-3.455 3.553A2.625 2.625 0 119.52 9.52l3.45-3.451a.75.75 0 111.061 1.06l-3.45 3.451a1.125 1.125 0 001.587 1.595l3.454-3.553a3 3 0 000-4.242z" clipRule="evenodd" /></svg>
                                    <input type="file" className="hidden" accept="image/*,video/*,audio/*" multiple disabled={bloqueadoSpam} onChange={(e) => {
                                        const nuevos = Array.from(e.target.files).slice(0, 4).map(f => ({ file: f, preview: URL.createObjectURL(f), tipo: f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : 'imagen' }))
                                        setArchivosComentario(prev => [...prev, ...nuevos].slice(0, 4))
                                        e.target.value = ''
                                    }} />
                                </label>
                            )}
                            <button type="submit" disabled={(!nuevoComentario.trim() && archivosComentario.length === 0) || bloqueadoSpam || esBloqueadoModYo} className="btn-accesible btn-primario h-11 px-6 font-semibold">
                                {esBloqueadoModYo ? '🚫' : (bloqueadoSpam ? `${cooldownSpam}s` : t('enviar'))}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    )
}
