'use client'
import Avatar from '../components/Avatar'
import Link from 'next/link'

import { useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '../components/UserProvider'
import { useSpamCooldown } from '../../hooks/useSpamCooldown'
import Cropper from 'react-easy-crop'
import { getCroppedImg } from '../../utils/cropUtils'
import CropPopup from '../components/CropPopup'
import Image from 'next/image'
import { useLanguage } from '../../contexts/LanguageContext'

const MAX_TEXTO = 2000
const MAX_ARCHIVOS = 2

// ─── Iconos ────────────────────────────────────────────────────────────────────

function IconoImagen({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21zM16.5 7.5h.008v.008h-.008V7.5z" />
        </svg>
    )
}

function IconoVideo({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
        </svg>
    )
}

function IconoAudio({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
        </svg>
    )
}

function IconoCerrar({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
    )
}

function IconoEditar({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M21.731 2.269a2.625 2.625 0 00-3.712 0l-1.157 1.157 3.712 3.712 1.157-1.157a2.625 2.625 0 000-3.712zM19.513 8.199l-3.712-3.712-8.4 8.4a5.25 5.25 0 00-1.32 2.214l-.8 2.685a.75.75 0 00.933.933l2.685-.8a5.25 5.25 0 002.214-1.32l8.4-8.4z" />
            <path d="M5.25 5.25a3 3 0 00-3 3v10.5a3 3 0 003 3h10.5a3 3 0 003-3V13.5a.75.75 0 00-1.5 0v5.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5V8.25a1.5 1.5 0 011.5-1.5h5.25a.75.75 0 000-1.5H5.25z" />
        </svg>
    )
}

// ─── Página principal ──────────────────────────────────────────────────────────

export default function PaginaPublicar() {
    const { usuario, cargando } = useUser()
    const { t, language } = useLanguage()
    const router = useRouter()
    const [texto, setTexto] = useState('')
    const [archivos, setArchivos] = useState([])
    const [previews, setPreviews] = useState([])
    const [transcripcion, setTranscripcion] = useState('')
    const [enviando, setEnviando] = useState(false)
    const [error, setError] = useState('')
    const { bloqueado: bloqueadoSpam, segundos: cooldownSpam, verificarRespuesta } = useSpamCooldown(600)
    const fileInputRef = useRef(null)

    // Crop state
    const [cropPendiente, setCropPendiente] = useState(null) // { file, src, editIndex }

    if (cargando) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="w-12 h-12 border-4 border-sorvired-500 border-t-transparent rounded-full animate-spin" aria-label={t('cargando')} />
            </div>
        )
    }

    if (!usuario) {
        return (
            <div className="max-w-xl mx-auto px-4 py-12 text-center">
                <div className="card p-8">
                    <p className="text-5xl mb-4">🔒</p>
                    <h1 className="text-accesible-xl font-bold mb-2 m-0" style={{ color: 'var(--color-texto)' }}>
                        {t('inicia_sesion_publicar')}
                    </h1>
                    <p className="text-sm mb-6 m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                        {t('necesitas_cuenta_publicar')}
                    </p>
                    <div className="flex justify-center gap-3">
                        <Link href="/login" className="btn-accesible btn-primario">{t('iniciar_sesion')}</Link>
                        <Link href="/" className="btn-accesible btn-neutro">{t('volver_inicio')}</Link>
                    </div>
                </div>
            </div>
        )
    }

    if (usuario.bloqueadoMod) {
        return (
            <div className="max-w-xl mx-auto px-4 py-12 text-center">
                <div className="card p-8 border-peligro-400">
                    <p className="text-5xl mb-4">🚫</p>
                    <h1 className="text-accesible-xl font-bold mb-2 m-0 text-peligro-600">
                        {t('titulo_bloqueado_mod') || 'Cuenta restringida'}
                    </h1>
                    <p className="text-sm mb-6 m-0 font-medium" style={{ color: 'var(--color-texto)' }}>
                        {t('mensaje_bloqueado_mod') || 'Estás bloqueado por moderación. No puedes publicar nada, solo leer.'}
                    </p>
                    <div className="flex justify-center">
                        <Link href="/" className="btn-accesible btn-neutro">{t('volver_inicio')}</Link>
                    </div>
                </div>
            </div>
        )
    }

    // ── Gestión de archivos ──────────────────────────────────────────────────

    const procesarArchivos = (seleccionados) => {
        setError('')

        if (archivos.length + seleccionados.length > MAX_ARCHIVOS) {
            setError(t('max_archivos_error', { max: MAX_ARCHIVOS }))
            return
        }

        const tiposValidos = [
            'image/jpeg', 'image/png', 'image/gif', 'image/webp',
            'video/mp4', 'video/webm',
            'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg'
        ]
        const invalidos = seleccionados.filter(f => !tiposValidos.includes(f.type))
        if (invalidos.length > 0) {
            setError(t('archivos_invalidos'))
            return
        }

        const todosArchivos = [...archivos, ...seleccionados]
        const tipos = todosArchivos.map(f => f.type.startsWith('image/') ? 'imagen' : f.type.startsWith('video/') ? 'video' : 'audio')
        const tiposUnicos = [...new Set(tipos)]
        if (tiposUnicos.length > 1 && (tiposUnicos.includes('video') || tiposUnicos.includes('audio'))) {
            setError(t('mezcla_archivos_error'))
            return
        }

        // Imágenes → popup de recorte (de una en una)
        const imagenes = seleccionados.filter(f => f.type.startsWith('image/'))
        const otros = seleccionados.filter(f => !f.type.startsWith('image/'))

        // Procesar no-imágenes directamente
        if (otros.length > 0) {
            const nuevasPreviews = otros.map(file => ({
                url: URL.createObjectURL(file),
                tipo: file.type.startsWith('video/') ? 'video' : 'audio',
                nombre: file.name,
                originalFile: file,
            }))
            setArchivos(prev => [...prev, ...otros])
            setPreviews(prev => [...prev, ...nuevasPreviews])
        }

        // Imágenes -> añadir directamente sin popup
        if (imagenes.length > 0) {
            const nuevasPreviews = imagenes.map(img => {
                const objectUrl = URL.createObjectURL(img)
                return {
                    url: objectUrl,
                    tipo: 'imagen',
                    nombre: img.name,
                    originalSrc: objectUrl, // Usar el mismo para evitar redundancia
                    originalFile: img,
                }
            })
            setArchivos(prev => [...prev, ...imagenes])
            setPreviews(prev => [...prev, ...nuevasPreviews])
        }
    }

    const handleArchivos = (e) => {
        const seleccionados = Array.from(e.target.files)
        e.target.value = '' // reset input
        procesarArchivos(seleccionados)
    }

    // Cuando el usuario aplica el recorte (nueva imagen o re-edición)
    const handleCropAplicar = (blob, cropState) => {
        const { file, src, editIndex } = cropPendiente
        const croppedFile = new File([blob], file.name, { type: blob.type || file.type })
        const croppedUrl = URL.createObjectURL(blob)

        if (editIndex !== null) {
            // Re-edición: reemplazar el existente
            const previewAnterior = previews[editIndex]
            // Solo revocar si la URL anterior NO era la original (ya que la original la necesitamos para re-recortar)
            if (previewAnterior.url && previewAnterior.url !== previewAnterior.originalSrc) {
                URL.revokeObjectURL(previewAnterior.url)
            }

            setArchivos(prev => prev.map((f, i) => i === editIndex ? croppedFile : f))
            setPreviews(prev => prev.map((p, i) => i === editIndex
                ? { ...p, url: croppedUrl, originalSrc: src, crop: cropState.crop, zoom: cropState.zoom }
                : p
            ))
        } else {
            // Nueva imagen (este flujo ya no se usa habitualmente al añadir, pero se mantiene por seguridad)
            setArchivos(prev => [...prev, croppedFile])
            setPreviews(prev => [...prev, {
                url: croppedUrl,
                tipo: 'imagen',
                nombre: file.name,
                originalSrc: src,
                originalFile: file,
            }])
        }

        setCropPendiente(null)
    }

    const handleCropCancelar = () => {
        if (cropPendiente?.src && cropPendiente.editIndex === null) {
            URL.revokeObjectURL(cropPendiente.src)
        }
        setCropPendiente(null)
    }

    // Abrir editor de recorte sobre un preview existente
    const reeditarCrop = (index) => {
        const preview = previews[index]
        if (preview.tipo !== 'imagen') return
        const src = preview.originalSrc || preview.url
        const file = preview.originalFile || archivos[index]
        setCropPendiente({
            file,
            src,
            editIndex: index,
            initialCrop: preview.crop,
            initialZoom: preview.zoom
        })
    }

    const quitarArchivo = (index) => {
        const preview = previews[index]
        if (preview.url) URL.revokeObjectURL(preview.url)
        if (preview.originalSrc && preview.originalSrc !== preview.url) {
            URL.revokeObjectURL(preview.originalSrc)
        }
        setArchivos(prev => prev.filter((_, i) => i !== index))
        setPreviews(prev => prev.filter((_, i) => i !== index))
    }

    // ── Publicar ─────────────────────────────────────────────────────────────

    const handlePublicar = async (e) => {
        e.preventDefault()
        if (!texto.trim() || bloqueadoSpam) {
            if (bloqueadoSpam) setError(t('espera_minutos', { min: Math.ceil(cooldownSpam / 60) }))
            else setError(t('obligatorio_texto'))
            return
        }

        setEnviando(true)
        setError('')

        try {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
            const formData = new FormData()
            formData.append('texto', texto.trim())
            if (transcripcion.trim()) formData.append('transcripcion', transcripcion.trim())
            archivos.forEach(file => formData.append('archivos', file))

            const res = await fetch('/api/publicaciones', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData,
            })

            if (verificarRespuesta(res)) {
                setError(t('espera_minutos', { min: 10 }))
                return
            }

            if (!res.ok) {
                const data = await res.json()
                throw new Error(data.mensaje || 'Error al publicar')
            }

            const data = await res.json()
            router.push(`/publicacion/${data._id}`)
        } catch (err) {
            setError(err.message)
        } finally {
            setEnviando(false)
        }
    }

    const necesitaTranscripcion = previews.some(p => p.tipo === 'video' || p.tipo === 'audio')

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <>
            {/* Popup de recorte */}
            {cropPendiente && (
                <CropPopup
                    src={cropPendiente.src}
                    initialCrop={cropPendiente.initialCrop}
                    initialZoom={cropPendiente.initialZoom}
                    onAplicar={handleCropAplicar}
                    onCancelar={handleCropCancelar}
                />
            )}

            <div className="max-w-2xl mx-auto px-4 py-6">
                <h1 className="text-accesible-2xl font-bold mb-6 m-0" style={{ color: 'var(--color-texto)' }}>
                    {t('crear_publicacion')}
                </h1>

                <form onSubmit={handlePublicar}>
                    <div className="card p-6">
                        {/* Avatar + Texto */}
                        <div className="flex gap-4 mb-4">
                            <Avatar
                                src={usuario.avatar}
                                alt={`Avatar de ${usuario.nombre}`}
                                className="w-12 h-12 rounded-full object-cover flex-shrink-0 border-2"
                                style={{ borderColor: 'var(--color-borde)' }}
                            />
                            <div className="flex-1">
                                <p className="font-semibold text-sm mb-2 m-0" style={{ color: 'var(--color-texto)' }}>
                                    {usuario.nombre}
                                </p>
                                <textarea
                                    className="w-full min-h-[120px] p-3 rounded-xl border outline-none text-accesible-base disabled:opacity-50"
                                    style={{
                                        backgroundColor: 'var(--color-fondo-secundario)',
                                        color: 'var(--color-texto)',
                                        borderColor: 'var(--color-borde)'
                                    }}
                                    placeholder={bloqueadoSpam ? t('espera_minutos', { min: Math.ceil(cooldownSpam / 60) }) : t('placeholder_publicar')}
                                    value={texto}
                                    onChange={(e) => setTexto(e.target.value)}
                                    maxLength={MAX_TEXTO}
                                    aria-label={t('texto_publicacion')}
                                    required
                                    disabled={bloqueadoSpam}
                                />
                                <p className="text-xs text-right mt-1 m-0" style={{ color: texto.length > MAX_TEXTO * 0.9 ? '#DC2626' : 'var(--color-texto-secundario)' }}>
                                    {texto.length} / {MAX_TEXTO}
                                </p>
                            </div>
                        </div>

                        {/* Previews */}
                        {previews.length > 0 && (
                            <div className={`grid gap-3 mb-4 ${previews.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                {previews.map((preview, i) => (
                                    <div
                                        key={i}
                                        className="relative rounded-xl overflow-hidden"
                                        style={{ backgroundColor: 'var(--color-fondo-secundario)' }}
                                    >
                                        {preview.tipo === 'imagen' && (
                                            <button
                                                type="button"
                                                onClick={() => reeditarCrop(i)}
                                                className="w-full h-48 p-0 border-none bg-transparent cursor-pointer relative block group"
                                                aria-label={t('recortar')}
                                            >
                                                <div className="relative w-full h-full">
                                                    <Image
                                                        src={preview.url}
                                                        alt={preview.nombre || ''}
                                                        fill
                                                        className="object-cover transition-opacity group-hover:opacity-80"
                                                    />
                                                </div>
                                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                                                    <IconoEditar className="w-8 h-8 text-white" />
                                                    <span className="text-white text-xs font-bold uppercase tracking-wider">{t('recortar')}</span>
                                                </div>
                                            </button>
                                        )}
                                        {preview.tipo === 'video' && (
                                            <video src={preview.url} controls className="w-full h-48 object-cover" />
                                        )}
                                        {preview.tipo === 'audio' && (
                                            <div className="p-4">
                                                <p className="text-sm font-medium mb-2 m-0" style={{ color: 'var(--color-texto)' }}>
                                                    🎵 {preview.nombre}
                                                </p>
                                                <audio src={preview.url} controls className="w-full" />
                                            </div>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => quitarArchivo(i)}
                                            className="absolute top-2 right-2 w-8 h-8 flex items-center justify-center rounded-full bg-black/60 text-white cursor-pointer border-none hover:bg-black/80 transition-colors z-10"
                                            aria-label={t('quitar', { nombre: preview.nombre })}
                                        >
                                            <IconoCerrar className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Transcripción */}
                        {necesitaTranscripcion && (
                            <div className="mb-4 p-4 rounded-xl border" style={{ borderColor: 'var(--color-borde)', backgroundColor: 'var(--color-fondo-secundario)' }}>
                                <label className="block font-semibold text-sm mb-2" style={{ color: 'var(--color-texto)' }}>
                                    {t('transcripcion_multimedia')}
                                    <span className="font-normal text-xs ml-2" style={{ color: 'var(--color-texto-secundario)' }}>
                                        {t('recomendada_accesibilidad')}
                                    </span>
                                </label>
                                <textarea
                                    className="w-full min-h-[80px] p-3 rounded-lg border outline-none text-sm"
                                    style={{
                                        backgroundColor: 'var(--color-superficie)',
                                        color: 'var(--color-texto)',
                                        borderColor: 'var(--color-borde)'
                                    }}
                                    placeholder={t('desc_multimedia_placeholder')}
                                    value={transcripcion}
                                    onChange={(e) => setTranscripcion(e.target.value)}
                                    aria-label={t('transcripcion_multimedia')}
                                />
                            </div>
                        )}

                        {/* Botones de adjuntar */}
                        <div className="flex items-center gap-2 mb-4 flex-wrap">
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleArchivos}
                                multiple
                                accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,audio/mpeg,audio/mp3,audio/wav,audio/ogg"
                                className="hidden"
                                aria-hidden="true"
                            />

                            <button
                                type="button"
                                onClick={() => { fileInputRef.current.accept = 'image/*'; fileInputRef.current.click() }}
                                disabled={archivos.length >= MAX_ARCHIVOS}
                                className="flex items-center gap-2 px-4 min-h-touch rounded-xl text-sm font-medium cursor-pointer border transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                style={{ backgroundColor: 'transparent', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                                aria-label={t('adjuntar_imagen')}
                            >
                                <IconoImagen className="w-5 h-5 text-exito-500" />
                                {t('imagen')}
                            </button>

                            <button
                                type="button"
                                onClick={() => { fileInputRef.current.accept = 'video/*'; fileInputRef.current.click() }}
                                disabled={archivos.length >= 1 || previews.some(p => p.tipo === 'imagen')}
                                className="flex items-center gap-2 px-4 min-h-touch rounded-xl text-sm font-medium cursor-pointer border transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                style={{ backgroundColor: 'transparent', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                                aria-label={t('adjuntar_video')}
                            >
                                <IconoVideo className="w-5 h-5 text-sorvired-400" />
                                {t('video')}
                            </button>

                            <button
                                type="button"
                                onClick={() => { fileInputRef.current.accept = 'audio/*'; fileInputRef.current.click() }}
                                disabled={archivos.length >= 1 || previews.some(p => p.tipo === 'imagen')}
                                className="flex items-center gap-2 px-4 min-h-touch rounded-xl text-sm font-medium cursor-pointer border transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                style={{ backgroundColor: 'transparent', color: 'var(--color-texto)', borderColor: 'var(--color-borde)' }}
                                aria-label={t('adjuntar_audio')}
                            >
                                <IconoAudio className="w-5 h-5 text-advertencia-500" />
                                {t('audio')}
                            </button>
                        </div>

                        {/* Error */}
                        {error && (
                            <div className="mb-4 p-3 rounded-xl border border-peligro-500/30 bg-peligro-50/10" role="alert">
                                <p className="text-sm text-peligro-500 font-medium m-0">{error}</p>
                            </div>
                        )}

                        {/* Botón publicar */}
                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => router.back()}
                                className="btn-accesible btn-neutro"
                                aria-label={t('cancelar')}
                            >
                                {t('cancelar')}
                            </button>
                            <button
                                type="submit"
                                disabled={enviando || !texto.trim() || bloqueadoSpam}
                                className="btn-accesible btn-primario disabled:opacity-50 disabled:cursor-not-allowed"
                                aria-label={t('publicar')}
                            >
                                {enviando ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        {t('publicando')}
                                    </>
                                ) : (
                                    bloqueadoSpam ? t('espera', { segundos: cooldownSpam }) : t('publicar')
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    )
}
