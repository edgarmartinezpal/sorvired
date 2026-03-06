'use client'

import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import Link from 'next/link'
import Avatar from '../components/Avatar'
import { useUser } from '../components/UserProvider'
import CropPopup from '../components/CropPopup'
import { useLanguage } from '../../contexts/LanguageContext'

function IconoAvatar({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
    </svg>
  )
}

function IconoUsuario({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

function IconoBio({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 011.037-.443 48.282 48.282 0 005.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
    </svg>
  )
}

function IconoCandado({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
    </svg>
  )
}

export default function AjustesPage() {
  const { t } = useLanguage()
  const { usuario, setUsuario, cargando } = useUser()
  const esBloqueadoModYo = usuario && usuario.bloqueadoMod && !(usuario.rols?.includes('mod') || usuario.rols?.includes('admin') || usuario.rols?.includes('creador'))
  const fileInputRef = useRef(null)

  // Datos originales (snapshot al cargar o tras guardar)
  const [datosOriginales, setDatosOriginales] = useState({ nombre: '', bio: '', avatar: null })

  // Datos editables
  const [nombre, setNombre] = useState('')
  const [bio, setBio] = useState('')
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [avatarFile, setAvatarFile] = useState(null)
  const [contrasenaActual, setContrasenaActual] = useState('')
  const [contrasenaNueva, setContrasenaNueva] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)
  const [eliminandoCuenta, setEliminandoCuenta] = useState(false)
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' })
  const [cropPendiente, setCropPendiente] = useState(null) // { file, src, crop, zoom }
  const [cropState, setCropState] = useState(null) // Guardar último crop/zoom para reedición

  // Cargar datos del usuario
  useEffect(() => {
    if (usuario) {
      const avatar = usuario.avatar && usuario.avatar.length > 0 ? usuario.avatar : null
      const datos = { nombre: usuario.nombre || '', bio: usuario.bio || '', avatar }
      setDatosOriginales(datos)
      setNombre(datos.nombre)
      setBio(datos.bio)
      setAvatarPreview(datos.avatar)
    }
  }, [usuario])

  // Auto-dismiss del mensaje después de 4 segundos
  useEffect(() => {
    if (mensaje.texto) {
      const timer = setTimeout(() => setMensaje({ tipo: '', texto: '' }), 4000)
      return () => clearTimeout(timer)
    }
  }, [mensaje])

  // Detectar cambios
  const hayCambios = useMemo(() => {
    if (nombre !== datosOriginales.nombre) return true
    if (bio !== datosOriginales.bio) return true
    if (avatarFile !== null) return true
    if (contrasenaActual.length > 0 || contrasenaNueva.length > 0) return true
    return false
  }, [nombre, bio, avatarFile, contrasenaActual, contrasenaNueva, datosOriginales])

  if (cargando) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-sorvired-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!usuario) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center">
        <div className="card p-8">
          <p className="text-5xl mb-4">🔒</p>
          <h1 className="text-accesible-xl font-bold mb-2 m-0" style={{ color: 'var(--color-texto)' }}>
            {t('entrar')}
          </h1>
          <p className="text-sm mb-6 m-0" style={{ color: 'var(--color-texto-secundario)' }}>
            {t('inicia_sesion_publicar')}
          </p>
          <Link href="/login" className="btn-accesible btn-primario">{t('entrar')}</Link>
        </div>
      </div>
    )
  }

  const handleAvatarChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setMensaje({ tipo: 'error', texto: t('solo_imagenes') })
      return
    }
    // Siempre abrir crop al subir (como pidió el usuario)
    setCropPendiente({ file, src: URL.createObjectURL(file) })
  }

  const handleApplyCrop = (blob, state) => {
    const file = new File([blob], cropPendiente.file.name, { type: 'image/jpeg' })
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(blob))
    setCropState(state)
    setCropPendiente(null)
  }

  const handleCancelar = () => {
    setNombre(datosOriginales.nombre)
    setBio(datosOriginales.bio)
    setAvatarPreview(datosOriginales.avatar)
    setAvatarFile(null)
    setContrasenaActual('')
    setContrasenaNueva('')
    setMensaje({ tipo: '', texto: '' })
  }

  const handleGuardar = async (e) => {
    e.preventDefault()
    if (!nombre.trim()) {
      setMensaje({ tipo: 'error', texto: t('nombre_obligatorio') })
      return
    }

    setGuardando(true)
    setMensaje({ tipo: '', texto: '' })

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token')

      // 1. Guardar datos de perfil (nombre, bio, avatar)
      const perfilCambiado = nombre !== datosOriginales.nombre || bio !== datosOriginales.bio || avatarFile !== null
      if (perfilCambiado) {
        const formData = new FormData()
        formData.append('nombre', nombre.trim())
        formData.append('bio', bio.trim())
        if (avatarFile) formData.append('avatar', avatarFile)

        const res = await fetch('/api/perfil/editar', {
          method: 'PUT',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData,
        })

        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.mensaje || t('error_guardar_perfil'))
        }

        const data = await res.json()
        setUsuario(data)
      }

      // 2. Cambiar contraseña si se rellenaron los campos
      if (contrasenaActual || contrasenaNueva) {
        if (!contrasenaActual || !contrasenaNueva) {
          setMensaje({ tipo: 'error', texto: t('rellena_campos') })
          setGuardando(false)
          return
        }

        if (contrasenaNueva.length < 8) {
          setMensaje({ tipo: 'error', texto: t('min_caracteres') })
          setGuardando(false)
          return
        }

        // Validación de complejidad de contraseña: 1 mayúscula, 1 número, 1 carácter especial y mínimo 8 caracteres
        const regexContrasena = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/
        if (!regexContrasena.test(contrasenaNueva)) {
          setMensaje({ tipo: 'error', texto: t('error_contrasena_requisitos') })
          setGuardando(false)
          return
        }

        const res = await fetch('/api/perfil/cambiar-contrasena', {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ contrasenaActual, contrasenaNueva }),
        })

        const data = await res.json()
        if (!res.ok) {
          setMensaje({ tipo: 'error', texto: data.mensaje || t('error_cambiar_contrasena') })
          setGuardando(false)
          return
        }
      }

      // Éxito: actualizar datos originales
      const nuevoAvatar = avatarFile
        ? avatarPreview // will be updated on next usuario load
        : datosOriginales.avatar
      setDatosOriginales({ nombre: nombre.trim(), bio: bio.trim(), avatar: usuario.avatar || nuevoAvatar })
      setAvatarFile(null)
      setContrasenaActual('')
      setContrasenaNueva('')
      setMensaje({ tipo: 'exito', texto: t('cambios_guardados') })
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
    } finally {
      setGuardando(false)
    }
  }

  const handleEliminarCuenta = async () => {
    try {
      setEliminandoCuenta(true)
      const token = localStorage.getItem('token')
      const res = await fetch('/api/perfil/eliminar-cuenta', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.mensaje || t('error_eliminar_cuenta'))
      }

      // Éxito: limpiar sesión y redirigir
      localStorage.removeItem('token')
      localStorage.removeItem('tokenCuentas')
      window.location.href = '/'
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
      setEliminandoCuenta(false)
      setShowConfirmDelete(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 pb-24">
      <h1 className="text-accesible-2xl font-bold mb-6 m-0" style={{ color: 'var(--color-texto)' }}>
        ⚙️ {t('ajustes_perfil')}
      </h1>

      {/* Toast de estado — fijo arriba centrado */}
      {mensaje.texto && (
        <div className="fixed top-20 left-1/2 z-50" style={{ transform: 'translateX(-50%)' }}>
          <div
            className="px-6 py-3 rounded-2xl border flex items-center gap-3"
            style={{
              backgroundColor: 'var(--color-superficie)',
              borderColor: mensaje.tipo === 'exito' ? '#059669' : '#DC2626',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.25)',
              width: 'fit-content',
              maxWidth: '90vw',
              animation: 'toastBajar 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
            role="alert"
          >
            <style>{`
              @keyframes toastBajar {
                from { opacity: 0; transform: translateY(-20px); }
                to { opacity: 1; transform: translateY(0); }
              }
            `}</style>
            <p className="text-sm font-semibold m-0" style={{ color: mensaje.tipo === 'exito' ? '#059669' : '#DC2626' }}>
              <span className="inline-block mr-2 flex-shrink-0">{mensaje.tipo === 'exito' ? '✅' : '❌'}</span>
              {mensaje.texto}
            </p>
            <button
              onClick={() => setMensaje({ tipo: '', texto: '' })}
              className="w-8 h-8 flex flex-shrink-0 items-center justify-center rounded-lg border-none bg-transparent cursor-pointer text-sm"
              style={{ color: 'var(--color-texto-secundario)' }}
              aria-label={t('cerrar')}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleGuardar}>
        {/* Avatar */}
        <div className="card p-6 mb-4">
          <h2 className="flex items-center gap-2 text-accesible-base font-bold m-0 mb-4" style={{ color: 'var(--color-texto)' }}>
            <IconoAvatar className="w-5 h-5" style={{ color: '#D97706' }} />
            {t('foto_perfil')}
          </h2>
          <div className="flex items-center gap-6">
            <Avatar
              src={avatarPreview}
              alt="Vista previa del avatar"
              className="w-20 h-20 rounded-full object-cover border-4"
              style={{ borderColor: '#D97706' }}
            />
            <div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAvatarChange}
                accept="image/*"
                className="hidden"
                aria-hidden="true"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current.click()}
                  disabled={esBloqueadoModYo}
                  className="btn-accesible btn-advertencia text-sm disabled:opacity-40"
                  aria-label={t('cambiar_foto')}
                >
                  <IconoAvatar className="w-5 h-5" />
                  {t('cambiar_foto')}
                </button>
                {avatarFile && (
                  <button
                    type="button"
                    onClick={() => setCropPendiente({ file: avatarFile, src: avatarPreview, ...cropState })}
                    disabled={esBloqueadoModYo}
                    className="btn-accesible btn-neutro text-sm disabled:opacity-40"
                    aria-label={t('recortar')}
                  >
                    {t('recortar')}
                  </button>
                )}
              </div>
              <p className="text-xs mt-2 m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                {t('formatos_avatar')}
              </p>
            </div>
          </div>
        </div>

        {/* Nombre */}
        <div className="card p-6 mb-4">
          <label
            htmlFor="nombre"
            className="flex items-center gap-2 text-accesible-base font-bold mb-3"
            style={{ color: 'var(--color-texto)' }}
          >
            <IconoUsuario className="w-5 h-5" style={{ color: '#059669' }} />
            {t('usuarios')}
          </label>
          <input
            type="text"
            id="nombre"
            className="input-accesible disabled:opacity-50"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder={t('nombre_completo')}
            required
            aria-label={t('usuarios')}
            disabled={esBloqueadoModYo}
          />
        </div>

        {/* Bio */}
        <div className="card p-6 mb-4">
          <label
            htmlFor="bio"
            className="flex items-center gap-2 text-accesible-base font-bold mb-3"
            style={{ color: 'var(--color-texto)' }}
          >
            <IconoBio className="w-5 h-5" style={{ color: '#1A56DB' }} />
            {t('biografia')}
          </label>
          <textarea
            id="bio"
            className="input-accesible resize-y min-h-[80px] disabled:opacity-50"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={t('cuentanos')}
            maxLength={300}
            aria-label={t('biografia')}
            disabled={esBloqueadoModYo}
          />
          <p className="text-xs text-right mt-1 m-0" style={{ color: bio.length > 270 ? '#DC2626' : 'var(--color-texto-secundario)' }}>
            {bio.length} / 300
          </p>
        </div>

        {/* Contraseña */}
        <div className="card p-6 mb-6">
          <h2 className="flex items-center gap-2 text-accesible-base font-bold m-0 mb-4" style={{ color: 'var(--color-texto)' }}>
            <IconoCandado className="w-5 h-5" style={{ color: '#DC2626' }} />
            {t('cambiar_contrasena')}
          </h2>
          <p className="text-xs mb-3 m-0" style={{ color: 'var(--color-texto-secundario)' }}>
            {t('deja_vacio_contrasena')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label htmlFor="contrasena-actual" className="text-sm font-medium mb-2 block" style={{ color: 'var(--color-texto)' }}>
                {t('contrasena_actual')}
              </label>
              <input
                type="password"
                id="contrasena-actual"
                className="input-accesible disabled:opacity-50"
                value={contrasenaActual}
                onChange={(e) => setContrasenaActual(e.target.value)}
                autoComplete="current-password"
                aria-label={t('contrasena_actual')}
                disabled={esBloqueadoModYo}
              />
            </div>
            <div className="flex-1">
              <label htmlFor="contrasena-nueva" className="text-sm font-medium mb-2 block" style={{ color: 'var(--color-texto)' }}>
                {t('contrasena_nueva')}
              </label>
              <input
                type="password"
                id="contrasena-nueva"
                className="input-accesible disabled:opacity-50"
                value={contrasenaNueva}
                onChange={(e) => setContrasenaNueva(e.target.value)}
                autoComplete="new-password"
                aria-label={t('contrasena_nueva')}
                disabled={esBloqueadoModYo}
              />
            </div>
          </div>
          <p className="text-[10px] mt-2 m-0" style={{ color: 'var(--color-texto-secundario)' }}>
            {t('error_contrasena_requisitos')}
          </p>
        </div>

        {/* Zona Peligrosa: Eliminar Cuenta */}
        {!esBloqueadoModYo && (
          <div className="card p-6 mb-4 border-dashed" style={{ borderColor: 'rgba(220, 38, 38, 0.3)' }}>
            <h2 className="flex items-center gap-2 text-accesible-base font-bold m-0 mb-2" style={{ color: '#DC2626' }}>
              ⚠️ {t('zona_peligrosa')}
            </h2>
            <p className="text-sm m-0 mb-4" style={{ color: 'var(--color-texto-secundario)' }}>
              {t('confirmar_eliminacion_mensaje')}
            </p>
            <button
              type="button"
              onClick={() => setShowConfirmDelete(true)}
              className="btn-accesible w-full sm:w-auto"
              style={{
                backgroundColor: 'rgba(220, 38, 38, 0.1)',
                color: '#DC2626',
                border: '1px solid rgba(220, 38, 38, 0.4)',
                padding: '10px 20px',
                borderRadius: '12px',
                fontWeight: '600'
              }}
            >
              🗑️ {t('eliminar_cuenta')}
            </button>
          </div>
        )}
      </form>

      {/* Barra de datos sin guardar — solo aparece si hay cambios */}
      {hayCambios && !esBloqueadoModYo && (
        <div className="fixed bottom-6 left-1/2 z-50" style={{ transform: 'translateX(-50%)' }}>
          <div
            className="px-6 py-3 rounded-2xl border flex items-center gap-6"
            style={{
              backgroundColor: 'var(--color-superficie)',
              borderColor: 'var(--color-borde)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.25)',
              width: 'max-content',
              maxWidth: '500px',
              animation: 'barraSubir 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          >
            <style>{`
              @keyframes barraSubir {
                from { opacity: 0; transform: translateY(20px); }
                to { opacity: 1; transform: translateY(0); }
              }
            `}</style>
            <p className="text-sm font-semibold m-0 flex items-center gap-2 whitespace-nowrap" style={{ color: '#D97706' }}>
              ⚠️ {t('datos_sin_guardar')}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCancelar}
                className="btn-accesible btn-neutro text-sm"
                style={{ minHeight: '40px', padding: '8px 16px' }}
                disabled={guardando}
              >
                {t('cancelar')}
              </button>
              <button
                type="button"
                onClick={handleGuardar}
                disabled={guardando}
                className="btn-accesible btn-exito text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ minHeight: '40px', padding: '8px 16px' }}
              >
                {guardando ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {t('publicando')}
                  </>
                ) : (
                  t('guardar')
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup de Recorte */}
      {cropPendiente && (
        <CropPopup
          src={cropPendiente.src}
          initialCrop={cropPendiente.crop}
          initialZoom={cropPendiente.zoom}
          circular={true}
          onAplicar={handleApplyCrop}
          onCancelar={() => setCropPendiente(null)}
        />
      )}

      {/* Modal de Confirmación de Eliminación */}
      {showConfirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="card p-8 max-w-md w-full animate-entrada" style={{ borderColor: 'var(--color-borde)' }}>
            <h2 className="text-xl font-bold m-0 mb-4 flex items-center gap-2" style={{ color: '#DC2626' }}>
              ⚠️ {t('confirmar_eliminacion_titulo')}
            </h2>
            <p className="text-sm leading-relaxed mb-8" style={{ color: 'var(--color-texto-secundario)' }}>
              {t('confirmar_eliminacion_mensaje')}
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={handleEliminarCuenta}
                disabled={eliminandoCuenta}
                className="btn-accesible w-full flex items-center justify-center gap-2"
                style={{
                  backgroundColor: '#DC2626',
                  color: 'white',
                  padding: '12px',
                  borderRadius: '12px',
                  fontWeight: '700'
                }}
              >
                {eliminandoCuenta ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  t('si_eliminar')
                )}
              </button>
              <button
                onClick={() => setShowConfirmDelete(false)}
                disabled={eliminandoCuenta}
                className="btn-accesible w-full btn-neutro"
                style={{ padding: '12px', borderRadius: '12px' }}
              >
                {t('cancelar')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
