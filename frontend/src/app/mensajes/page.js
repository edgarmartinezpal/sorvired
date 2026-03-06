'use client'
import Avatar from '../components/Avatar'
import Image from 'next/image'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams, useRouter as useNextRouter } from 'next/navigation'
import { getSocket } from '../../utils/socketCliente'
import { useUser } from '../components/UserProvider'
import { useSpamCooldown } from '../../hooks/useSpamCooldown'
import { tiempoRelativo } from '../../utils/tiempoRelativo'
import Link from 'next/link'
import TarjetaMensajePublicacion from '../components/TarjetaMensajePublicacion'
import { useLanguage } from '../../contexts/LanguageContext'
import MultimediaSelector from '../components/MultimediaSelector'

function IconoMensaje({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7.5 8.25h9m-9 3h5.25M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  )
}

export default function MensajesPage() {
  const { t } = useLanguage()
  const { usuario } = useUser()
  const nextRouter = useNextRouter()
  const [conversaciones, setConversaciones] = useState([])
  const [conversacionActiva, setConversacionActiva] = useState(null)
  const [mensajes, setMensajes] = useState([])
  const [nuevoMensaje, setNuevoMensaje] = useState('')
  const [cargandoConversaciones, setCargandoConversaciones] = useState(true)
  const [cargandoMensajes, setCargandoMensajes] = useState(false)
  const [paginaActual, setPaginaActual] = useState(1)
  const [hayMasMensajes, setHayMasMensajes] = useState(false)
  const [cargandoMasMensajes, setCargandoMasMensajes] = useState(false)
  const { bloqueado: bloqueadoSpam, segundos: cooldownSpam, iniciarCooldown, verificarRespuesta } = useSpamCooldown(60)
  const [editandoId, setEditandoId] = useState(null)
  const [textoEditado, setTextoEditado] = useState('')
  const abrirChatRef = useRef(false)
  const scrollContainerRef = useRef(null)
  const mensajesFinalRef = useRef(null)
  const [ignorarSiguienteScrollRef, setIgnorarSiguienteScrollRef] = useState(false) // Para evitar saltos al cargar más (fix: era ref, ahora state o mantener ref)
  const [notifBloqueadoMod, setNotifBloqueadoMod] = useState(null) // mensaje de aviso
  const [archivosSeleccionados, setArchivosSeleccionados] = useState([])
  const [respondiendoA, setRespondiendoA] = useState(null)
  const [imagenAmpliada, setImagenAmpliada] = useState(null)

  const searchParams = useSearchParams()

  const token = useMemo(() => {
    if (typeof window === 'undefined') return null
    return localStorage.getItem('token') || sessionStorage.getItem('token')
  }, [])

  // Scroll al fondo del contenedor del chat (no de la página)
  // siempre=true -> fuerza scroll (mensajes propios o al abrir chat)
  // siempre=false -> solo si ya estamos abajo (mensajes ajenos)
  const scrollAlFondo = (siempre = true) => {
    const container = scrollContainerRef.current
    if (!container) return
    if (siempre) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'auto' })
    } else {
      const { scrollTop, scrollHeight, clientHeight } = container
      const estaAbajo = scrollHeight - scrollTop - clientHeight < 80
      if (estaAbajo) {
        container.scrollTo({ top: container.scrollHeight, behavior: 'auto' })
      }
    }
  }

  useEffect(() => {
    if (!token) return

    const socket = getSocket(token)

    const handlerNuevoMensaje = (mensaje) => {
      setMensajes((prev) => {
        if (!conversacionActiva || mensaje.conversacion.toString() !== conversacionActiva._id.toString()) {
          return prev
        }
        return [...prev, mensaje]
      })

      setConversaciones((prev) =>
        prev.map((conv) => {
          if (conv._id === mensaje.conversacion.toString()) {
            const esActiva = conversacionActiva?._id === conv._id
            return {
              ...conv,
              ultimoMensaje: mensaje,
              ultimaActividad: mensaje.createdAt,
              noLeidos: esActiva ? 0 : (conv.noLeidos || 0) + 1
            }
          }
          return conv
        })
      )

      // Si es la activa, marcar como leído en el backend
      if (conversacionActiva?._id === mensaje.conversacion.toString() && mensaje.remitente?._id.toString() !== usuario?._id.toString()) {
        marcarComoLeida(conversacionActiva._id)
      }

      // Solo scrollear si ya estaba abajo (mensaje de otro usuario)
      const esMio = mensaje.remitente?._id.toString() === usuario?._id.toString() || mensaje.remitente.toString() === usuario?._id.toString()
      scrollAlFondo(esMio)
    }

    socket.on('nuevoMensaje', handlerNuevoMensaje)

    const handlerMensajeEditado = (mensajeActualizado) => {
      setMensajes(prev => prev.map(m => m._id === mensajeActualizado._id ? mensajeActualizado : m))
    }
    socket.on('mensajeEditado', handlerMensajeEditado)

    const handlerMensajeEliminado = ({ _id }) => {
      setMensajes(prev => prev.filter(m => m._id !== _id))
    }
    socket.on('mensajeEliminado', handlerMensajeEliminado)

    return () => {
      socket.off('nuevoMensaje', handlerNuevoMensaje)
      socket.off('mensajeEditado', handlerMensajeEditado)
      socket.off('mensajeEliminado', handlerMensajeEliminado)
    }
  }, [token, conversacionActiva, usuario])

  useEffect(() => {
    const cargarConversaciones = async () => {
      if (!token) return
      try {
        setCargandoConversaciones(true)
        const res = await fetch('/api/mensajes/conversaciones', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (!res.ok) {
          const texto = await res.text()
          console.error('Error HTTP al cargar conversaciones:', res.status, texto)
          setConversaciones([])
          return
        }
        const data = await res.json()
        setConversaciones(Array.isArray(data) ? data : [])
      } catch (err) {
        console.error('Error al cargar conversaciones:', err)
      } finally {
        setCargandoConversaciones(false)
      }
    }

    cargarConversaciones()
  }, [token])

  // Abrir automáticamente el chat con un usuario concreto si viene en la URL (?userId=...)
  useEffect(() => {
    const userId = searchParams?.get('userId')
    if (!token || !userId) return

    // Guard: evitar doble llamada por React Strict Mode
    if (abrirChatRef.current) return
    abrirChatRef.current = true

    const abrirChat = async () => {
      try {
        const res = await fetch('/api/mensajes/conversaciones', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ participantes: [userId], esGrupo: false }),
        })
        if (res.status === 403) {
          const data = await res.json().catch(() => ({}))
          if (data.bloqueadoMod) {
            setNotifBloqueadoMod(data.mensaje || 'Este usuario ha sido bloqueado por moderación.')
            nextRouter.replace('/mensajes', { scroll: false })
          }
          abrirChatRef.current = false
          return
        }
        if (!res.ok) {
          const texto = await res.text()
          console.error('Error HTTP al crear/obtener conversación:', res.status, texto)
          abrirChatRef.current = false
          return
        }
        const conv = await res.json()
        // Añadir a la lista si no existe ya
        setConversaciones(prev => {
          const yaExiste = prev.some(c => c._id === conv._id)
          return yaExiste ? prev : [conv, ...prev]
        })
        await seleccionarConversacion(conv)
        // Limpiar el param de la URL para que no se vuelva a ejecutar
        nextRouter.replace('/mensajes', { scroll: false })
      } catch (err) {
        console.error('Error al abrir conversación desde perfil:', err)
        abrirChatRef.current = false
      }
    }

    abrirChat()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, searchParams])

  const seleccionarConversacion = async (conv) => {
    if (!token) return
    setConversacionActiva(conv)
    setCargandoMensajes(true)

    try {
      const res = await fetch(`/api/mensajes/conversaciones/${conv._id}/mensajes?pagina=1&limite=25`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (!res.ok) {
        const texto = await res.text()
        console.error('Error HTTP al cargar mensajes:', res.status, texto)
        setMensajes([])
        return
      }
      const data = await res.json()
      setMensajes(data.mensajes || [])
      setPaginaActual(1)
      setHayMasMensajes(data.paginaActual < data.totalPaginas)

      const socket = getSocket(token)
      socket.emit('joinConversation', conv._id)

      // Marcar como leída
      marcarComoLeida(conv._id)

      // Scroll al fondo al cambiar de conversación
      setTimeout(() => scrollAlFondo(true), 50)
    } catch (err) {
      console.error('Error al cargar mensajes:', err)
    } finally {
      setCargandoMensajes(false)
    }
  }

  const marcarComoLeida = async (convId) => {
    if (!token) return
    try {
      await fetch(`/api/mensajes/conversaciones/${convId}/leer`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      })
      // Actualizar localmente la lista de conversaciones
      setConversaciones(prev => prev.map(c => c._id === convId ? { ...c, noLeidos: 0 } : c))
      // Disparar evento para que el Navbar sepa que debe refrescar (opcional, el intervalo lo hará)
      window.dispatchEvent(new CustomEvent('mensajesLeidos'))
    } catch (err) {
      console.error('Error al marcar como leída:', err)
    }
  }

  const cargarMasMensajes = async () => {
    if (!token || !conversacionActiva || cargandoMasMensajes || !hayMasMensajes) return

    const scrollContainer = scrollContainerRef.current
    const scrollHeightAntes = scrollContainer.scrollHeight

    try {
      setCargandoMasMensajes(true)
      const siguientePagina = paginaActual + 1
      const res = await fetch(`/api/mensajes/conversaciones/${conversacionActiva._id}/mensajes?pagina=${siguientePagina}&limite=25`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (!res.ok) return

      const data = await res.json()
      const nuevosMensajes = data.mensajes || []

      setMensajes(prev => [...nuevosMensajes, ...prev])
      setPaginaActual(siguientePagina)
      setHayMasMensajes(data.paginaActual < data.totalPaginas)

      // Mantener posición del scroll
      setTimeout(() => {
        if (scrollContainer) {
          scrollContainer.scrollTop = scrollContainer.scrollHeight - scrollHeightAntes
        }
      }, 0)

    } catch (err) {
      console.error('Error al cargar más mensajes:', err)
    } finally {
      setCargandoMasMensajes(false)
    }
  }

  const handleScroll = (e) => {
    if (e.target.scrollTop === 0 && hayMasMensajes && !cargandoMasMensajes) {
      cargarMasMensajes()
    }
  }

  const handleEnviar = async (e) => {
    e.preventDefault()
    if (!token || !conversacionActiva || bloqueadoSpam) return
    if (!nuevoMensaje.trim() && archivosSeleccionados.length === 0) return

    const formData = new FormData()
    if (nuevoMensaje.trim()) formData.append('texto', nuevoMensaje.trim())
    if (respondiendoA) formData.append('respuestaA', respondiendoA._id)

    archivosSeleccionados.forEach(arc => {
      formData.append('archivos', arc.file)
    })

    setNuevoMensaje('')
    setArchivosSeleccionados([])
    setRespondiendoA(null)

    try {
      const res = await fetch(`/api/mensajes/conversaciones/${conversacionActiva._id}/mensajes`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })

      if (verificarRespuesta(res)) return

      if (!res.ok) {
        console.error('Error al enviar mensaje')
        return
      }

      // Scroll forzado al enviar el mensaje propio
      scrollAlFondo(true)
    } catch (err) {
      console.error('Error al enviar mensaje:', err)
    }
  }

  const handleEliminar = async (mensajeId) => {
    if (!conversacionActiva || !token) return
    try {
      await fetch(`/api/mensajes/conversaciones/${conversacionActiva._id}/mensajes/${mensajeId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      // El socket actualizará la lista
    } catch (err) {
      console.error('Error al eliminar mensaje:', err)
    }
  }

  const handleConfirmarEdicion = async (mensajeId) => {
    if (!textoEditado.trim() || !conversacionActiva || !token) return
    try {
      await fetch(`/api/mensajes/conversaciones/${conversacionActiva._id}/mensajes/${mensajeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ texto: textoEditado.trim() }),
      })
      setEditandoId(null)
      setTextoEditado('')
    } catch (err) {
      console.error('Error al editar mensaje:', err)
    }
  }

  const nombreConversacion = (conv) => {
    if (conv.esGrupo && conv.nombreGrupo) return conv.nombreGrupo
    const otros = (conv.participantes || []).filter((p) => p._id.toString() !== usuario?._id.toString())
    if (otros.length === 0 && conv.participantes?.[0]) return conv.participantes[0].nombre
    return otros.map((p) => p.nombre).join(', ')
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="text-accesible-2xl font-bold mb-2 m-0 flex items-center gap-2" style={{ color: 'var(--color-texto)' }}>
        <IconoMensaje className="w-7 h-7" />
        {t('mensajes')}
      </h1>
      <p className="text-sm mb-6 m-0" style={{ color: 'var(--color-texto-secundario)' }}>
        {t('desc_mensajes')}
      </p>
      {/* Aviso usuario bloqueado por moderación */}
      {notifBloqueadoMod && (
        <div
          role="alert"
          className="mb-4 px-4 py-3 rounded-xl flex items-center gap-3 text-sm"
          style={{ backgroundColor: '#FEF3C7', border: '1px solid #F59E0B', color: '#92400E' }}
        >
          <span>🚫</span>
          <span className="flex-1">{notifBloqueadoMod}</span>
          <button
            onClick={() => setNotifBloqueadoMod(null)}
            className="border-none bg-transparent cursor-pointer font-bold"
            style={{ color: '#92400E' }}
            aria-label="Cerrar aviso"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)] h-[70vh]">
        {/* Lista de conversaciones */}
        <aside
          className="card flex flex-col overflow-hidden"
          aria-label="Lista de conversaciones"
        >
          <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--color-borde)' }}>
            <p className="text-sm font-semibold m-0" style={{ color: 'var(--color-texto)' }}>
              {t('conversaciones')}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto">
            {cargandoConversaciones && (
              <div className="p-4 text-sm" style={{ color: 'var(--color-texto-secundario)' }}>
                {t('cargando_conversaciones')}
              </div>
            )}

            {!cargandoConversaciones && conversaciones.length === 0 && (
              <div className="p-4 text-sm" style={{ color: 'var(--color-texto-secundario)' }}>
                {t('no_conversaciones')}{' '}
                <Link href="/explorar" style={{ color: '#1A56DB' }}>
                  {t('explora_usuarios')}
                </Link>{' '}
                {t('para_iniciar_chat')}
              </div>
            )}

            {conversaciones.map((conv) => {
              const activa = conversacionActiva?._id === conv._id
              const ultimo = conv.ultimoMensaje
              const otro = (conv.participantes || []).find((p) => p._id.toString() !== usuario?._id.toString())
              const noLeidos = conv.noLeidos || 0
              const tieneNoLeidos = noLeidos > 0 && !activa

              // Texto del último mensaje para el preview
              let previewTexto = ''
              if (ultimo) {
                if (ultimo.texto) {
                  previewTexto = ultimo.texto
                } else if (ultimo.publicacionCompartida) {
                  previewTexto = t('mensaje_publicacion_compartida')
                } else {
                  previewTexto = t('mensaje_archivo')
                }
              }

              return (
                <button
                  key={conv._id}
                  onClick={() => seleccionarConversacion(conv)}
                  className="w-full text-left px-4 py-3 flex items-center gap-3 border-b cursor-pointer border-none hover:bg-black/5"
                  style={{
                    borderColor: 'var(--color-borde)',
                    backgroundColor: activa ? 'var(--color-fondo-secundario)' : 'transparent',
                    color: 'var(--color-texto)',
                  }}
                >
                  {/* Avatar con punto de no leído */}
                  <div className="relative flex-shrink-0">
                    <Link href={`/perfil/${otro?._id}`} onClick={(e) => e.stopPropagation()}>
                      <Avatar
                        src={otro?.avatar}
                        alt={otro?.nombre || 'Conversación'}
                        className="w-10 h-10 rounded-full object-cover hover:opacity-80 transition-opacity"
                      />
                    </Link>
                    {tieneNoLeidos && (
                      <span
                        className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2"
                        style={{
                          backgroundColor: '#E3342F',
                          borderColor: 'var(--color-superficie)',
                        }}
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className="text-sm m-0 truncate"
                      style={{
                        fontWeight: tieneNoLeidos ? 700 : 600,
                        color: otro?.bloqueadoMod ? '#DC2626' : (tieneNoLeidos ? '#fff' : 'var(--color-texto)'),
                      }}
                    >
                      {nombreConversacion(conv)}
                      {otro?.bloqueadoMod && (
                        <span className="ml-1 text-[10px]" title="Bloqueado por moderación">🔒</span>
                      )}
                    </p>
                    {ultimo && (
                      <p
                        className="text-xs m-0 truncate"
                        style={{
                          color: tieneNoLeidos ? 'rgba(255,255,255,0.8)' : 'var(--color-texto-secundario)',
                          fontWeight: tieneNoLeidos ? 600 : 400,
                        }}
                      >
                        {ultimo.remitente?._id === usuario?._id ? t('tú') : ''}
                        {previewTexto}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    {conv.ultimaActividad && (
                      <span
                        className="text-[11px]"
                        style={{ color: tieneNoLeidos ? 'rgba(255,255,255,0.6)' : 'var(--color-texto-secundario)' }}
                      >
                        {tiempoRelativo(conv.ultimaActividad, t)}
                      </span>
                    )}
                    {tieneNoLeidos && (
                      <span
                        className="text-[11px] font-bold rounded-full px-1.5 py-0.5 min-w-[20px] text-center leading-none"
                        style={{ backgroundColor: '#1A56DB', color: '#fff' }}
                        aria-label={t('mas_mensajes_no_leidos', { num: noLeidos })}
                      >
                        {noLeidos > 99 ? '99+' : noLeidos}
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </aside>

        {/* Chat activo */}
        <section className="card flex flex-col overflow-hidden" aria-label="Chat">
          {!conversacionActiva && (
            <div className="flex-1 flex items-center justify-center p-4 text-sm text-center" style={{ color: 'var(--color-texto-secundario)' }}>
              {t('selecciona_conversacion')}
            </div>
          )}

          {conversacionActiva && (
            <>
              <header
                className="px-4 py-3 border-b flex items-center gap-3"
                style={{ borderColor: 'var(--color-borde)' }}
              >
                <Link
                  href={`/perfil/${(conversacionActiva.participantes || []).find(p => p._id.toString() !== usuario?._id.toString())?._id}`}
                  className="flex items-center gap-3 hover:opacity-80 transition-opacity"
                >
                  <Avatar
                    src={(conversacionActiva.participantes || []).find(p => p._id.toString() !== usuario?._id.toString())?.avatar}
                    alt=""
                    className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                  />
                  <div>
                    <p className="text-sm font-semibold m-0" style={{ color: (conversacionActiva.participantes || []).find(p => p._id.toString() !== usuario?._id.toString())?.bloqueadoMod ? '#DC2626' : 'var(--color-texto)' }}>
                      {nombreConversacion(conversacionActiva)}
                      {(conversacionActiva.participantes || []).find(p => p._id.toString() !== usuario?._id.toString())?.bloqueadoMod && (
                        <span className="ml-1" title="Bloqueado por moderación">🔒</span>
                      )}
                    </p>
                    <p className="text-xs m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                      {conversacionActiva.esGrupo ? t('chat_grupo') : t('chat_privado')}
                    </p>
                  </div>
                </Link>
              </header>

              <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto px-4 py-3 space-y-2"
              >
                {cargandoMasMensajes && (
                  <div className="flex justify-center p-2 text-xs opacity-60">
                    {t('cargando_mensajes_anteriores')}
                  </div>
                )}

                {bloqueadoSpam && (
                  <div className="sticky top-0 z-10 mx-auto mb-4 w-fit animate-bounce rounded-full bg-red-600 px-4 py-1.5 text-xs font-bold text-white shadow-lg">
                    {t('no_spam', { segundos: cooldownSpam })}
                  </div>
                )}

                {cargandoMensajes && (
                  <div className="text-sm" style={{ color: 'var(--color-texto-secundario)' }}>
                    {t('cargando_mensajes')}
                  </div>
                )}

                {!cargandoMensajes && mensajes.length === 0 && (
                  <div className="text-sm" style={{ color: 'var(--color-texto-secundario)' }}>
                    {t('sin_mensajes')}
                  </div>
                )}

                {mensajes.map((m) => {
                  const esMio = m.remitente?._id.toString() === usuario?._id.toString()
                  const editando = editandoId === m._id
                  return (
                    <div
                      key={m._id}
                      id={`msg-${m._id}`}
                      className={`flex items-end gap-2 group ${esMio ? 'justify-end' : 'justify-start'}`}
                    >
                      {/* Botones de acción — solo en mis mensajes, al hacer hover */}
                      {!usuario?.bloqueadoMod && !editando && (
                        <div className={`flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ${esMio ? 'order-first' : 'order-last'}`}>
                          <button
                            onClick={() => setRespondiendoA(m)}
                            title={t('responder')}
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-xs border-none cursor-pointer transition-colors"
                            style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto-secundario)' }}
                          >
                            ↩️
                          </button>
                          {esMio && (
                            <>
                              <button
                                onClick={() => { setEditandoId(m._id); setTextoEditado(m.texto) }}
                                title={t('editar')}
                                className="w-7 h-7 flex items-center justify-center rounded-lg text-xs border-none cursor-pointer transition-colors"
                                style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto-secundario)' }}
                                disabled={!!m.publicacionCompartida}
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => handleEliminar(m._id)}
                                title={t('eliminar')}
                                className="w-7 h-7 flex items-center justify-center rounded-lg text-xs border-none cursor-pointer transition-colors"
                                style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto-secundario)' }}
                              >
                                🗑️
                              </button>
                            </>
                          )}
                        </div>
                      )}

                      <div
                        className="max-w-[75%] rounded-2xl px-3 py-2 text-sm"
                        style={{
                          backgroundColor: esMio ? '#1A56DB' : 'var(--color-fondo-secundario)',
                          color: esMio ? '#ffffff' : 'var(--color-texto)',
                        }}
                      >
                        {!esMio && (
                          <p className="text-[11px] font-semibold m-0 mb-1 opacity-80">
                            {m.remitente?.nombre}
                          </p>
                        )}

                        {editando ? (
                          <div className="flex flex-col gap-2">
                            <textarea
                              className="w-full rounded-lg px-2 py-1 text-sm outline-none resize-none border"
                              style={{
                                backgroundColor: 'rgba(255,255,255,0.15)',
                                color: '#ffffff',
                                borderColor: 'rgba(255,255,255,0.3)',
                                minHeight: '60px',
                              }}
                              value={textoEditado}
                              onChange={(e) => setTextoEditado(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleConfirmarEdicion(m._id) }
                                if (e.key === 'Escape') { setEditandoId(null); setTextoEditado('') }
                              }}
                              autoFocus
                              maxLength={2000}
                            />
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => { setEditandoId(null); setTextoEditado('') }}
                                className="px-3 py-1 rounded-lg text-xs font-medium border-none cursor-pointer"
                                style={{ backgroundColor: 'rgba(255,255,255,0.15)', color: '#fff' }}
                              >
                                {t('cancelar')}
                              </button>
                              <button
                                onClick={() => handleConfirmarEdicion(m._id)}
                                disabled={!textoEditado.trim()}
                                className="px-3 py-1 rounded-lg text-xs font-medium border-none cursor-pointer disabled:opacity-40"
                                style={{ backgroundColor: '#ffffff', color: '#1A56DB' }}
                              >
                                {t('guardar')}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {m.respuestaA && (
                              <div
                                className="mb-2 p-2 rounded-lg border-l-4 cursor-pointer hover:opacity-80 transition-opacity"
                                style={{
                                  backgroundColor: 'rgba(0,0,0,0.1)',
                                  borderColor: esMio ? '#fff' : '#1A56DB',
                                  fontSize: '0.75rem'
                                }}
                                onClick={() => {
                                  // Función para saltar al mensaje original (simple scroll por ahora)
                                  const el = document.getElementById(`msg-${m.respuestaA._id}`);
                                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                }}
                              >
                                <p className="font-bold m-0 mb-1 opacity-80" style={{ color: esMio ? '#fff' : 'var(--color-texto)' }}>
                                  {m.respuestaA.remitente?.nombre || t('usuario')}
                                </p>
                                <p className="m-0 truncate" style={{ color: esMio ? '#fff' : 'var(--color-texto)' }}>
                                  {m.respuestaA.texto || (m.respuestaA.archivos?.length ? t('mensaje_archivo') : '...')}
                                </p>
                              </div>
                            )}
                            {m.archivos && m.archivos.length > 0 && (
                              <div className={`grid gap-1 mb-2 ${m.archivos.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                {m.archivos.map((arc, i) => (
                                  <div key={i} className="rounded-xl overflow-hidden shadow-sm border" style={{ borderColor: 'var(--color-borde)' }}>
                                    {arc.tipo === 'imagen' && (
                                      <button
                                        type="button"
                                        onClick={() => setImagenAmpliada({ url: arc.url, nombre: arc.nombre || '' })}
                                        className="w-full p-0 border-none bg-transparent cursor-zoom-in block"
                                        aria-label="Ver imagen completa"
                                      >
                                        <div className="relative w-full h-60 rounded-xl overflow-hidden">
                                          <Image
                                            src={arc.url}
                                            alt=""
                                            fill
                                            className="object-cover hover:opacity-90 transition-opacity"
                                          />
                                        </div>
                                      </button>
                                    )}
                                    {arc.tipo === 'video' && (
                                      <video src={arc.url} controls className="w-full h-auto max-h-60" />
                                    )}
                                    {arc.tipo === 'audio' && (
                                      <audio src={arc.url} controls className="w-full pt-1 px-1" />
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                            {m.texto && (
                              <p className="m-0 whitespace-pre-wrap break-words">{m.texto}</p>
                            )}
                            {m.publicacionCompartida && (
                              <TarjetaMensajePublicacion
                                publicacion={m.publicacionCompartida}
                                esMio={esMio}
                              />
                            )}
                          </>
                        )}

                        <p
                          className="text-[10px] mt-1 text-right opacity-75"
                          style={{ color: esMio ? '#E5E7EB' : 'var(--color-texto-secundario)' }}
                        >
                          {tiempoRelativo(m.createdAt, t)}{m.editado ? ` · ${t('editado')}` : ''}
                        </p>
                      </div>
                    </div>
                  )
                })}
                <div ref={mensajesFinalRef} />
              </div>

              {/* Lightbox imagen ampliada */}
              {imagenAmpliada && (
                <div
                  className="fixed inset-0 z-[2000] flex items-center justify-center p-4"
                  style={{ backgroundColor: 'rgba(0,0,0,0.92)' }}
                  onClick={() => setImagenAmpliada(null)}
                  role="dialog"
                  aria-modal="true"
                >
                  <button
                    onClick={() => setImagenAmpliada(null)}
                    className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full border-none cursor-pointer z-10 text-white font-bold text-lg"
                    style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}
                    aria-label="Cerrar"
                  >
                    X
                  </button>
                  <div className="relative w-full h-full max-w-full max-h-[90vh]">
                    <Image
                      src={imagenAmpliada.url}
                      alt={imagenAmpliada.nombre}
                      fill
                      className="rounded-2xl object-contain"
                      style={{ boxShadow: '0 25px 60px rgba(0,0,0,0.8)' }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                </div>
              )}

              {(() => {
                const esMod = usuario?.rols && (usuario.rols.includes('mod') || usuario.rols.includes('admin') || usuario.rols.includes('creador'));
                const esBloqueadoModYo = usuario?.bloqueadoMod && !esMod;
                const otro = (conversacionActiva.participantes || []).find(p => p._id.toString() !== usuario?._id.toString());
                const estaBloqueadoOtro = otro?.bloqueadoMod && !esMod;

                return (
                  <form
                    onSubmit={handleEnviar}
                    className="px-4 py-3 border-t flex flex-col gap-2"
                    style={{ borderColor: 'var(--color-borde)' }}
                  >
                    {estaBloqueadoOtro && (
                      <div className="text-[11px] font-medium py-1 px-3 rounded-lg flex items-center gap-2" style={{ backgroundColor: '#FEF3C7', color: '#92400E' }}>
                        🚫 No puedes enviar mensajes a este usuario porque ha sido bloqueado por moderación.
                      </div>
                    )}
                    {esBloqueadoModYo && (
                      <div className="text-[11px] font-medium py-1 px-3 rounded-lg flex items-center gap-2" style={{ backgroundColor: '#FEE2E2', color: '#991B1B' }}>
                        🚫 {t('mensaje_bloqueado_mod') || 'Tu cuenta está bajo restricción de solo lectura.'}
                      </div>
                    )}

                    {respondiendoA && (
                      <div className="flex items-center justify-between p-2 rounded-xl text-xs" style={{ backgroundColor: 'var(--color-fondo-secundario)', borderLeft: '4px solid #1A56DB' }}>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold m-0" style={{ color: 'var(--color-texto)' }}>{t('respondiendo_a')} {respondiendoA.remitente?.nombre}</p>
                          <p className="m-0 truncate opacity-70" style={{ color: 'var(--color-texto)' }}>{respondiendoA.texto || t('mensaje_archivo')}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRespondiendoA(null)}
                          className="bg-transparent border-none cursor-pointer p-1 text-base opacity-50 hover:opacity-100"
                        >
                          ✕
                        </button>
                      </div>
                    )}

                    <div className="flex flex-col gap-2">
                      <MultimediaSelector
                        archivos={archivosSeleccionados}
                        setArchivos={setArchivosSeleccionados}
                        maxArchivos={4}
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          className="flex-1 h-11 px-3 rounded-xl border outline-none text-sm disabled:opacity-50"
                          style={{
                            backgroundColor: 'var(--color-fondo-secundario)',
                            color: 'var(--color-texto)',
                            borderColor: 'var(--color-borde)',
                          }}
                          placeholder={esBloqueadoModYo ? (t('mensaje_bloqueado_mod') || "Cuenta restringida") : (estaBloqueadoOtro ? "Chat bloqueado" : (bloqueadoSpam ? t('espera', { segundos: cooldownSpam }) : t('escribe_mensaje')))}
                          value={nuevoMensaje}
                          onChange={(e) => setNuevoMensaje(e.target.value)}
                          maxLength={2000}
                          disabled={bloqueadoSpam || estaBloqueadoOtro || esBloqueadoModYo}
                        />
                        <button
                          type="submit"
                          disabled={(!nuevoMensaje.trim() && archivosSeleccionados.length === 0) || bloqueadoSpam || estaBloqueadoOtro || esBloqueadoModYo}
                          className="min-w-touch min-h-[44px] px-4 rounded-xl font-medium text-sm transition-all cursor-pointer border-none disabled:opacity-40 disabled:cursor-not-allowed bg-sorvired-500 text-white hover:bg-sorvired-600"
                        >
                          {esBloqueadoModYo ? '🚫' : (bloqueadoSpam ? `${cooldownSpam}s` : t('enviar'))}
                        </button>
                      </div>
                    </div>
                  </form>
                );
              })()}
            </>
          )}
        </section>
      </div>
    </div>
  )
}

