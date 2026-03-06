'use client'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import useSWR from 'swr'
import { useLanguage } from '../../contexts/LanguageContext'
import PerfilWrapper from './PerfilWrapper.js'
import Avatar from './Avatar'
import { useUser } from './UserProvider'
import NotificacionesDropdown from './NotificacionesDropdown.js'
import { tiempoRelativo } from '../../utils/tiempoRelativo'

const sorviredLogo = '/logo-sorvired-2.png'

/**
 * FETCH REUTILIZABLE PARA SWR
 * Obtiene datos de la API utilizando el token de sesión si existe.
 */
const fetcher = async (url) => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token')
  if (!token) return null
  const res = await fetch(url, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) return null
  return res.json()
}

// === ICONOS SVG ACCESIBLES ===
// Se usan roles aria-hidden="true" porque el texto descriptivo ya está en los enlaces.

function IconoInicio({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />
      <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15.75a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-4.5a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.432z" />
    </svg>
  )
}

function IconoExplorar({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M10.5 3.75a6.75 6.75 0 100 13.5 6.75 6.75 0 000-13.5zM2.25 10.5a8.25 8.25 0 1114.59 5.28l4.69 4.69a.75.75 0 11-1.06 1.06l-4.69-4.69A8.25 8.25 0 012.25 10.5z" clipRule="evenodd" />
    </svg>
  )
}

function IconoMensajes({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4.913 2.658c2.075-.27 4.19-.408 6.337-.408 2.147 0 4.262.139 6.337.408 1.922.25 3.291 1.861 3.405 3.727a4.403 4.403 0 00-1.032-.211 50.89 50.89 0 00-8.42 0c-2.358.196-4.04 2.19-4.04 4.434v4.286a4.47 4.47 0 002.433 3.984L7.28 21.53A.75.75 0 016 21v-4.03a48.527 48.527 0 01-1.087-.128C2.905 16.58 1.5 14.833 1.5 12.862V6.638c0-1.97 1.405-3.718 3.413-3.979z" />
      <path d="M15.75 7.5c-1.376 0-2.739.057-4.086.169C10.124 7.797 9 9.103 9 10.609v4.285c0 1.507 1.128 2.814 2.67 2.94 1.243.102 2.5.157 3.768.165l2.782 2.781a.75.75 0 001.28-.53v-2.39l.33-.026c1.542-.125 2.67-1.433 2.67-2.94v-4.286c0-1.505-1.125-2.811-2.664-2.94A49.392 49.392 0 0015.75 7.5z" />
    </svg>
  )
}

function IconoNotificaciones({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M5.25 9a6.75 6.75 0 0113.5 0v.75c0 2.123.8 4.057 2.118 5.52a.75.75 0 01-.297 1.206c-1.544.57-3.16.99-4.831 1.243a3.75 3.75 0 11-7.48 0 24.585 24.585 0 01-4.831-1.244.75.75 0 01-.298-1.205A8.217 8.217 0 005.25 9.75V9zm4.502 8.9a2.25 2.25 0 004.496 0 25.057 25.057 0 01-4.496 0z" clipRule="evenodd" />
    </svg>
  )
}

function IconoCrear({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M12 3.75a.75.75 0 01.75.75v6.75h6.75a.75.75 0 010 1.5h-6.75v6.75a.75.75 0 01-1.5 0v-6.75H4.5a.75.75 0 010-1.5h6.75V4.5a.75.75 0 01.75-.75z" clipRule="evenodd" />
    </svg>
  )
}

function IconoMenu({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
    </svg>
  )
}

function IconoCerrar({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

/**
 * COMPONENTE NAVBAR PRINCIPAL
 * Este es el corazón de la navegación. Gestiona:
 * - Sesión de usuario (vía UserProvider).
 * - Búsqueda global con debounce de 400ms.
 * - Conteo de mensajes y notificaciones no leídas en tiempo real (SWR).
 * - Menú lateral adaptativo para móviles.
 */
export default function NavbarWrapper() {
  const { t } = useLanguage()
  const { usuario, setUsuario } = useUser()

  // Verificación de si el usuario tiene restricciones por un moderador
  const esBloqueadoModYo = usuario && usuario.bloqueadoMod && !(usuario.rols?.includes('mod') || usuario.rols?.includes('admin') || usuario.rols?.includes('creador'))

  const pathname = usePathname()
  const router = useRouter()

  // Estados para UI y búsqueda
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [resultadosBusqueda, setResultadosBusqueda] = useState(null)
  const [mostrarResultados, setMostrarResultados] = useState(false)
  const [panelNotifAbierto, setPanelNotifAbierto] = useState(false)

  // Referencias para manejar clics fuera de los paneles
  const busquedaRef = useRef(null)
  const timeoutRef = useRef(null)
  const notifRef = useRef(null)

  // OBTENCIÓN AUTOMÁTICA DE NOTIFICACIONES (Cada 30s)
  const { data: dataNotif, mutate: mutateNotif } = useSWR(
    usuario ? '/api/notificaciones/no-leidas' : null,
    fetcher,
    { refreshInterval: 30000 }
  )
  const notificacionesNoLeidas = dataNotif?.count || 0

  // OBTENCIÓN AUTOMÁTICA DE MENSAJES (Cada 30s)
  const { data: dataMsg, mutate: mutateMsg } = useSWR(
    usuario ? '/api/mensajes/no-leidos' : null,
    fetcher,
    { refreshInterval: 30000 }
  )
  const mensajesNoLeidos = dataMsg?.count || 0

  // Escuchar eventos globales para forzar la actualización de contadores
  useEffect(() => {
    if (!usuario) return
    const handleNotif = () => mutateNotif()
    const handleMsg = () => mutateMsg()
    window.addEventListener('notificacionesLeidas', handleNotif)
    window.addEventListener('mensajesLeidos', handleMsg)
    return () => {
      window.removeEventListener('notificacionesLeidas', handleNotif)
      window.removeEventListener('mensajesLeidos', handleMsg)
    }
  }, [usuario, mutateNotif, mutateMsg])

  // LÓGICA DE BÚSQUEDA CON DEBOUNCE
  // Espera a que el usuario deje de escribir antes de llamar al servidor.
  useEffect(() => {
    if (busqueda.trim().length === 0) {
      setResultadosBusqueda(null)
      setMostrarResultados(false)
      return
    }

    if (timeoutRef.current) clearTimeout(timeoutRef.current)

    timeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/busqueda?q=${encodeURIComponent(busqueda)}`)
        const data = await res.json()
        setResultadosBusqueda(data)
        setMostrarResultados(true)
      } catch (err) {
        console.error('Error en búsqueda:', err)
      }
    }, 400) // 400ms de calma antes de buscar

    return () => clearTimeout(timeoutRef.current)
  }, [busqueda])

  // CERRAR PANELES AL HACER CLIC FUERA
  useEffect(() => {
    const handleClickFuera = (e) => {
      if (busquedaRef.current && !busquedaRef.current.contains(e.target)) {
        setMostrarResultados(false)
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setPanelNotifAbierto(false)
      }
    }
    document.addEventListener('mousedown', handleClickFuera)
    return () => document.removeEventListener('mousedown', handleClickFuera)
  }, [])

  // Configuración de los enlaces principales de la navegación
  const enlacesNav = [
    { href: '/', label: t('inicio'), icono: IconoInicio },
    { href: '/explorar', label: t('explorar'), icono: IconoExplorar },
    { href: '/mensajes', label: t('mensajes'), icono: IconoMensajes },
  ]

  const enlaceActivo = (href) => pathname === href

  return (
    <>
      {/* BARRA DE NAVEGACIÓN (Escritorio y Base) */}
      <nav
        className="fixed top-0 left-0 right-0 z-[999] h-[72px] px-4 lg:px-6 flex items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--color-navbar)' }}
        role="navigation"
        aria-label="Navegación principal"
      >
        {/* === ZONA IZQUIERDA: Logo + Enlaces === */}
        <div className="flex items-center gap-2 lg:gap-4 flex-shrink-0">
          {/* Botón hamburguesa (solo visible en móviles) */}
          <button
            className="lg:hidden w-11 h-11 flex items-center justify-center text-white rounded-xl transition-all duration-200 border border-white/10 hover:bg-white/10 focus:ring-2 focus:ring-sorvired-400/50 outline-none"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(8px)'
            }}
            onClick={() => setMenuMovilAbierto(!menuMovilAbierto)}
            aria-label={menuMovilAbierto ? t('cerrar_menu') : t('abrir_menu')}
            aria-expanded={menuMovilAbierto}
          >
            {menuMovilAbierto ? (
              <IconoCerrar className="w-6 h-6 animate-scale-in" />
            ) : (
              <IconoMenu className="w-6 h-6 animate-scale-in" />
            )}
          </button>

          {/* Logo de la aplicación */}
          <Link href="/" className="flex items-center gap-2 flex-shrink-0" aria-label={t('logo_inicio')}>
            <Image
              src={sorviredLogo}
              alt="SorviRed"
              width={44}
              height={44}
              className="rounded-lg"
            />
            <span className="hidden xl:block text-white font-bold text-lg tracking-tight">
              SorviRed
            </span>
          </Link>

          {/* Enlaces de navegación - Solo escritorio (lg) */}
          <ul className="hidden lg:flex list-none m-0 p-0 items-center gap-1">
            {enlacesNav.map(({ href, label, icono: Icono }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={`relative flex items-center gap-2 px-4 min-h-touch rounded-xl font-medium transition-all duration-200 ${enlaceActivo(href)
                    ? 'bg-sorvired-500 text-white shadow-lg shadow-sorvired-500/30'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                    }`}
                  aria-label={label}
                  aria-current={enlaceActivo(href) ? 'page' : undefined}
                >
                  <Icono className="w-5 h-5" />
                  <span className="hidden xl:inline">{label}</span>
                  {/* Badge de mensajes no leídos */}
                  {href === '/mensajes' && mensajesNoLeidos > 0 && (
                    <span
                      className="flex items-center justify-center text-[11px] font-bold rounded-full min-w-[18px] h-[18px] px-1 leading-none"
                      style={{ backgroundColor: '#E3342F', color: '#fff' }}
                      aria-label={`${mensajesNoLeidos} mensajes no leídos`}
                    >
                      {mensajesNoLeidos > 99 ? '99+' : mensajesNoLeidos}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* === ZONA CENTRAL: Barra de búsqueda (Oculta en móviles pequeños) === */}
        <div className="flex-1 max-w-lg hidden md:block relative" ref={busquedaRef}>
          <div className="relative">
            <IconoExplorar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
            <input
              type="search"
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white/10 text-white placeholder:text-gray-400 border border-white/10 focus:border-sorvired-400 focus:bg-white/15 outline-none transition-all"
              placeholder={t('buscar')}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onFocus={() => resultadosBusqueda && setMostrarResultados(true)}
              aria-label={t('buscar')}
              role="searchbox"
            />
          </div>

          {/* DROP-DOWN DE RESULTADOS DE BÚSQUEDA */}
          {mostrarResultados && resultadosBusqueda && (
            <div
              className="absolute top-full mt-2 w-full rounded-xl shadow-2xl overflow-hidden border animate-scale-in z-50"
              style={{ backgroundColor: 'var(--color-superficie)', borderColor: 'var(--color-borde)' }}
              role="listbox"
              aria-label={t('resultados_busqueda')}
            >
              {/* Sección de Usuarios encontrados */}
              {resultadosBusqueda.usuarios?.length > 0 && (
                <div className="p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--color-texto-secundario)' }}>
                    {t('usuarios')}
                  </p>
                  {resultadosBusqueda.usuarios.map(u => (
                    <Link
                      key={u._id}
                      href={`/perfil/${u._id}`}
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-sorvired-500/10 transition-colors text-left"
                      onClick={() => { setMostrarResultados(false); setBusqueda('') }}
                      role="option"
                    >
                      <Avatar src={u.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                      <div>
                        <p className="font-medium text-sm" style={{ color: 'var(--color-texto)' }}>{u.nombre}</p>
                        {u.bio && <p className="text-xs truncate max-w-[200px]" style={{ color: 'var(--color-texto-secundario)' }}>{u.bio}</p>}
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {/* Sección de Publicaciones encontradas */}
              {resultadosBusqueda.publicaciones?.length > 0 && (
                <div className="p-3 border-t" style={{ borderColor: 'var(--color-borde)' }}>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--color-texto-secundario)' }}>
                    {t('publicaciones')}
                  </p>
                  {resultadosBusqueda.publicaciones.map(p => (
                    <Link
                      key={p._id}
                      href={`/publicacion/${p._id}`}
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-sorvired-500/10 transition-colors text-left"
                      onClick={() => { setMostrarResultados(false); setBusqueda('') }}
                      role="option"
                    >
                      <Avatar src={p.autor?.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                      <div className="min-w-0">
                        <p className="font-medium text-sm" style={{ color: 'var(--color-texto)' }}>{p.autor?.nombre}</p>
                        <p className="text-xs truncate" style={{ color: 'var(--color-texto-secundario)' }}>{p.texto}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {/* Estado sin resultados */}
              {resultadosBusqueda.usuarios?.length === 0 && resultadosBusqueda.publicaciones?.length === 0 && (
                <div className="p-6 text-center">
                  <p className="text-sm" style={{ color: 'var(--color-texto-secundario)' }}>
                    {t('sin_resultados', { busqueda })}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* === ZONA DERECHA: Acciones rápidas y Perfil === */}
        <div className="flex items-center gap-1 lg:gap-2 flex-shrink-0">
          {/* Botón para crear nueva publicación (oculto si el usuario está bloqueado) */}
          {usuario && !esBloqueadoModYo && (
            <Link
              href="/publicar"
              className="min-w-touch min-h-touch flex items-center justify-center rounded-xl bg-exito-500 hover:bg-exito-600 text-white transition-all duration-200 hover:shadow-lg hover:shadow-exito-500/30 hover:-translate-y-0.5"
              aria-label={t('crear_publicacion_label')}
            >
              <IconoCrear className="w-6 h-6" />
            </Link>
          )}

          {/* Icono de campana con menú desplegable de notificaciones */}
          {usuario && (
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setPanelNotifAbierto(prev => !prev)}
                className="relative min-w-touch min-h-touch flex items-center justify-center rounded-xl text-gray-300 hover:bg-white/10 hover:text-white transition-colors border-none bg-transparent cursor-pointer"
                aria-label={`${t('notificaciones')}${notificacionesNoLeidas > 0 ? `, ${notificacionesNoLeidas} ${t('sin_leer')}` : ''}`}
                aria-expanded={panelNotifAbierto}
              >
                <IconoNotificaciones className="w-6 h-6" />
                {notificacionesNoLeidas > 0 && (
                  <span
                    className="absolute top-1 right-1 min-w-[20px] h-5 flex items-center justify-center rounded-full bg-peligro-500 text-white text-xs font-bold px-1 animate-pulse-badge"
                    aria-hidden="true"
                  >
                    {notificacionesNoLeidas > 99 ? '99+' : notificacionesNoLeidas}
                  </span>
                )}
              </button>
              {panelNotifAbierto && (
                <NotificacionesDropdown
                  onCerrar={() => setPanelNotifAbierto(false)}
                  onLeidaChange={() => mutateNotif()}
                />
              )}
            </div>
          )}

          {/* Menú de sesión de usuario (Login/Logout/Avatar) */}
          <PerfilWrapper usuario={usuario} setUsuario={setUsuario} />
        </div>
      </nav>

      {/* === MENÚ LATERAL MÓVIL (OVERLAY) === */}
      {/* Fondo oscuro detrás del menú lateral en móviles */}
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-[1001] lg:hidden transition-all duration-300 ${menuMovilAbierto ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        onClick={() => setMenuMovilAbierto(false)}
        aria-hidden="true"
      />

      {/* Sidebar móvil que se desliza desde la izquierda */}
      <aside
        className={`fixed top-0 left-0 w-[280px] h-full bg-[#0a0a0a] z-[1002] lg:hidden transition-transform duration-300 ease-out flex flex-col border-r border-white/5 ${menuMovilAbierto ? 'translate-x-0 shadow-2xl shadow-black/50' : '-translate-x-full'
          }`}
        aria-label="Menú móvil"
      >
        {/* Cabecera del menú móvil */}
        <div className="p-6 flex items-center justify-between border-b border-white/5">
          <Link href="/" className="flex items-center gap-2" onClick={() => setMenuMovilAbierto(false)}>
            <Image src={sorviredLogo} alt="SorviRed" width={32} height={32} />
            <span className="text-white font-bold tracking-tight">SorviRed</span>
          </Link>
          <button
            onClick={() => setMenuMovilAbierto(false)}
            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white transition-colors"
            aria-label={t('cerrar_menu')}
          >
            <IconoCerrar className="w-5 h-5" />
          </button>
        </div>

        {/* Enlaces de navegación móviles */}
        <div className="p-4 flex flex-col gap-1">
          {enlacesNav.map(({ href, label, icono: Icono }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuMovilAbierto(false)}
              className={`flex items-center gap-3 p-3 rounded-xl font-medium transition-all ${enlaceActivo(href)
                ? 'bg-sorvired-500 text-white shadow-lg shadow-sorvired-500/20'
                : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
            >
              <Icono className="w-5 h-5" />
              <span>{label}</span>
              {href === '/mensajes' && mensajesNoLeidos > 0 && (
                <span className="ml-auto bg-peligro-500 text-white text-[11px] font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
                  {mensajesNoLeidos}
                </span>
              )}
            </Link>
          ))}
        </div>

        {/* Pie del menú móvil con versión e información */}
        <div className="mt-auto p-6 text-center border-t border-white/5 bg-white/[0.02]">
          <p className="text-[11px] text-gray-500 uppercase tracking-widest font-semibold mb-1">
            SorviRed Next v3.0
          </p>
          <p className="text-[10px] text-gray-600">
            &copy; {new Date().getFullYear()} Edgar Martínez
          </p>
        </div>
      </aside>

    </>
  )
}
