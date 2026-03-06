'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Avatar from './Avatar'
import { useTheme } from 'next-themes'
import { useState, useEffect } from 'react'
import { useLanguage } from '../../contexts/LanguageContext'
import Tooltip from '@mui/material/Tooltip'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Divider from '@mui/material/Divider'
import PopupState, { bindTrigger, bindMenu } from 'material-ui-popup-state'

// === ICONOS SVG AUXILIARES PARA EL MENÚ DE PERFIL ===

function IconoAjustes({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M11.078 2.25c-.917 0-1.699.663-1.85 1.567L9.05 4.889c-.02.12-.115.26-.297.348a7.493 7.493 0 00-.986.57c-.166.115-.334.126-.45.083L6.3 5.508a1.875 1.875 0 00-2.282.819l-.922 1.597a1.875 1.875 0 00.432 2.385l.84.692c.095.078.17.229.154.43a7.598 7.598 0 000 1.139c.015.2-.059.352-.153.43l-.841.692a1.875 1.875 0 00-.432 2.385l.922 1.597a1.875 1.875 0 002.282.818l1.019-.382c.115-.043.283-.031.45.082.312.214.641.405.985.57.182.088.277.228.297.35l.178 1.071c.151.904.933 1.567 1.85 1.567h1.844c.916 0 1.699-.663 1.85-1.567l.178-1.072c.02-.12.114-.26.297-.349.344-.165.673-.356.985-.57.167-.114.335-.125.45-.082l1.02.382a1.875 1.875 0 002.28-.819l.923-1.597a1.875 1.875 0 00-.432-2.385l-.84-.692c-.095-.078-.17-.229-.154-.43a7.614 7.614 0 000-1.139c-.016-.2.059-.352.153-.43l.84-.692c.708-.582.891-1.59.433-2.385l-.922-1.597a1.875 1.875 0 00-2.282-.818l-1.02.382c-.114.043-.282.031-.449-.083a7.49 7.49 0 00-.985-.57c-.183-.087-.277-.227-.297-.348l-.179-1.072a1.875 1.875 0 00-1.85-1.567h-1.843zM12 15.75a3.75 3.75 0 100-7.5 3.75 3.75 0 000 7.5z" clipRule="evenodd" />
    </svg>
  )
}

function IconoLogout({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M7.5 3.75A1.5 1.5 0 006 5.25v13.5a1.5 1.5 0 001.5 1.5h6a1.5 1.5 0 001.5-1.5V15a.75.75 0 011.5 0v3.75a3 3 0 01-3 3h-6a3 3 0 01-3-3V5.25a3 3 0 013-3h6a3 3 0 013 3V9A.75.75 0 0115 9V5.25a1.5 1.5 0 00-1.5-1.5h-6zm10.72 4.72a.75.75 0 011.06 0l3 3a.75.75 0 010 1.06l-3 3a.75.75 0 11-1.06-1.06l1.72-1.72H9a.75.75 0 010-1.5h10.94l-1.72-1.72a.75.75 0 010-1.06z" clipRule="evenodd" />
    </svg>
  )
}

function IconoSol({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.166a.75.75 0 00-1.06-1.06l-1.591 1.59a.75.75 0 101.06 1.061l1.591-1.59zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.834 18.894a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 10-1.061 1.06l1.59 1.591zM12 18a.75.75 0 01.75.75V21a.75.75 0 01-1.5 0v-2.25A.75.75 0 0112 18zM7.758 17.303a.75.75 0 00-1.061-1.06l-1.591 1.59a.75.75 0 001.06 1.061l1.591-1.59zM6 12a.75.75 0 01-.75.75H3a.75.75 0 010-1.5h2.25A.75.75 0 016 12zM6.697 7.757a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 00-1.061 1.06l1.59 1.591z" />
    </svg>
  )
}

function IconoLuna({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M9.528 1.718a.75.75 0 01.162.819A8.97 8.97 0 009 6a9 9 0 009 9 8.97 8.97 0 003.463-.69.75.75 0 01.981.98 10.503 10.503 0 01-9.694 6.46c-5.799 0-10.5-4.701-10.5-10.5 0-4.368 2.667-8.112 6.46-9.694a.75.75 0 01.818.162z" clipRule="evenodd" />
    </svg>
  )
}

function IconoCheck({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M19.916 4.626a.75.75 0 01.208 1.04l-9 13.5a.75.75 0 01-1.154.114l-6-6a.75.75 0 011.06-1.06l5.353 5.353 8.493-12.739a.75.75 0 011.04-.208z" clipRule="evenodd" />
    </svg>
  )
}

function IconoIdioma({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M4.485 12.312a.75.75 0 01.493-.924 38.39 38.39 0 00-.067-7.662.75.75 0 01.625-.823c3.174-.362 6.474-.504 9.8-.422.356.01.677.218.847.527a3.84 3.84 0 01.614 1.761 7.503 7.503 0 001.492.145.75.75 0 01.73.924 38.39 38.39 0 01-1.061 6.131.75.75 0 01-.625.823c-3.174.362-6.474.504-9.8.422a.75.75 0 01-.64-.475 3.84 3.84 0 00-.614-1.761 7.504 7.504 0 01-1.492-.145zM16.118 10.533c.227-.03.43-.163.546-.361.306-.522.542-1.087.7-1.678a24.963 24.963 0 00-1.495-.147 8.826 8.826 0 01-.564 1.936c.21.114.414.256.608.423.064.055.132.097.205.127zM20.25 18a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75z" clipRule="evenodd" />
    </svg>
  )
}

/**
 * COMPONENTE PERFIL WRAPPER
 * Gestiona el menú de usuario en la Navbar, incluyendo sesión, tema, idioma y accesibilidad.
 */
export default function PerfilWrapper({ usuario, setUsuario }) {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const { language, changeLanguage, t, narradorActive, toggleNarrador } = useLanguage()
  const [mounted, setMounted] = useState(false)
  const [daltonismo, setDaltonismo] = useState('normal')

  // EFECTO: CARGA DE CONFIGURACIÓN DE DALTONISMO DESDE LOCALSTORAGE
  useEffect(() => {
    setMounted(true)
    const saved = localStorage.getItem('daltonismo') || 'normal'
    setDaltonismo(saved)
    document.documentElement.setAttribute('data-daltonismo', saved)
  }, [])

  /**
   * CAMBIA EL MODO DE DALTONISMO
   * Aplica un atributo al <html> para que el CSS use filtros de color globales.
   */
  const cambiarDaltonismo = (modo) => {
    setDaltonismo(modo)
    localStorage.setItem('daltonismo', modo)
    document.documentElement.setAttribute('data-daltonismo', modo)
  }

  const toggleTema = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  // ESTADO PARA EL SUBMENÚ DE SELECCIÓN DE IDIOMA
  const [anchorElIdioma, setAnchorElIdioma] = useState(null)

  const openIdioma = (event) => {
    setAnchorElIdioma(event.currentTarget)
  }

  const closeIdioma = () => {
    setAnchorElIdioma(null)
  }

  const selectIdioma = (lang, popupState) => {
    changeLanguage(lang)
    closeIdioma()
    popupState.close()
  }

  const cerrarSesion = (popupState) => {
    popupState.close()
    localStorage.removeItem('token')
    sessionStorage.removeItem('token')
    setUsuario(null)
    router.push('/')
  }

  // SI EL USUARIO ESTÁ AUTENTICADO: MOSTRAR MENÚ DESPLEGABLE CON MATERIAL UI
  if (usuario) {
    return (
      <PopupState variant="popover" popupId="cuenta-popup-menu">
        {(popupState) => (
          <>
            {/* BOTÓN DISPARADOR (Trigger) */}
            <button
              className="min-w-touch min-h-touch flex items-center gap-2 rounded-xl px-2 text-white hover:bg-white/10 transition-colors cursor-pointer border-none bg-transparent"
              {...bindTrigger(popupState)}
              aria-label={t('ver_perfil_de', { nombre: usuario.nombre })}
            >
              <Avatar
                src={usuario.avatar}
                alt={`Avatar de ${usuario.nombre}`}
                className="w-10 h-10 rounded-full object-cover border-2 border-white/20"
              />
              <span className="hidden xl:block text-sm font-medium max-w-[100px] truncate">
                {usuario.nombre}
              </span>
            </button>

            {/* MENÚ DE OPCIONES */}
            <Menu
              {...bindMenu(popupState)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              slotProps={{
                paper: {
                  sx: {
                    borderRadius: '16px',
                    marginTop: '8px',
                    minWidth: 220,
                    backgroundColor: 'var(--color-superficie)',
                    color: 'var(--color-texto)',
                    border: '1px solid var(--color-borde)',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                    '& .MuiList-root': { padding: '8px' },
                  }
                }
              }}
            >
              {/* CABECERA CON DATOS DEL USUARIO */}
              <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--color-borde)' }}>
                <p className="font-semibold text-sm" style={{ color: 'var(--color-texto)' }}>{usuario.nombre}</p>
                <p className="text-xs" style={{ color: 'var(--color-texto-secundario)' }}>{usuario.correo}</p>
              </div>

              {/* OPCIÓN: MI PERFIL */}
              <MenuItem
                onClick={() => { popupState.close(); router.push(`/perfil/${usuario._id}`); }}
                sx={{
                  borderRadius: '12px',
                  minHeight: '48px',
                  margin: '4px 0',
                  fontFamily: 'Poppins',
                  color: 'var(--color-texto)',
                  '&:hover': { backgroundColor: 'var(--color-superficie-hover)' }
                }}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 mr-3" style={{ color: '#1A56DB' }} aria-hidden="true">
                  <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
                </svg>
                {t('perfil')}
              </MenuItem>

              <Divider sx={{ borderColor: 'var(--color-borde)', margin: '4px 0' }} />

              {/* OPCIÓN: AJUSTES */}
              <MenuItem
                onClick={() => { popupState.close(); router.push('/dashboard'); }}
                sx={{
                  borderRadius: '12px',
                  minHeight: '48px',
                  margin: '4px 0',
                  fontFamily: 'Poppins',
                  color: 'var(--color-texto)',
                  '&:hover': { backgroundColor: 'var(--color-superficie-hover)' }
                }}
              >
                <IconoAjustes className="w-5 h-5 mr-3" style={{ color: 'var(--color-texto-secundario)' }} />
                {t('ajustes')}
              </MenuItem>

              {/* OPCIÓN: PANEL ADMIN (Condicional según rol) */}
              {(usuario.rols?.includes('admin') || usuario.rols?.includes('creador')) && (
                <MenuItem
                  onClick={() => { popupState.close(); router.push('/admin'); }}
                  sx={{
                    borderRadius: '12px',
                    minHeight: '48px',
                    margin: '4px 0',
                    fontFamily: 'Poppins',
                    color: '#D97706',
                    '&:hover': { backgroundColor: '#D9770610' }
                  }}
                >
                  <span className="w-5 h-5 mr-3 text-center leading-5 text-base" aria-hidden="true">⭐</span>
                  {t('panel_admin')}
                </MenuItem>
              )}

              {/* OPCIÓN: IDIOMA CON SUBMENÚ */}
              <MenuItem
                onClick={openIdioma}
                sx={{
                  borderRadius: '12px',
                  minHeight: '48px',
                  margin: '4px 0',
                  fontFamily: 'Poppins',
                  color: 'var(--color-texto)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  '&:hover': { backgroundColor: 'var(--color-superficie-hover)' }
                }}
              >
                <div className="flex items-center">
                  <IconoIdioma className="w-5 h-5 mr-3 text-sorvired-400" />
                  {t('idioma')}
                </div>
                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </MenuItem>

              {/* SUBMENÚ DE IDIOMAS */}
              <Menu
                anchorEl={anchorElIdioma}
                open={Boolean(anchorElIdioma)}
                onClose={closeIdioma}
                anchorOrigin={{ vertical: 'center', horizontal: 'left' }}
                transformOrigin={{ vertical: 'center', horizontal: 'right' }}
                slotProps={{
                  paper: {
                    sx: {
                      borderRadius: '16px',
                      minWidth: 160,
                      backgroundColor: 'var(--color-superficie)',
                      color: 'var(--color-texto)',
                      border: '1px solid var(--color-borde)',
                      boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                      padding: '4px',
                    }
                  }
                }}
              >
                {[
                  { id: 'es', label: 'Castellano' },
                  { id: 'en', label: 'English' },
                  { id: 'zh', label: '中文 (繁體)' },
                  { id: 'ja', label: '日本語' },
                  { id: 'ru', label: 'Русский' }
                ].map((lang) => (
                  <MenuItem
                    key={lang.id}
                    onClick={() => selectIdioma(lang.id, popupState)}
                    sx={{
                      borderRadius: '10px',
                      fontSize: '13px',
                      fontFamily: 'Poppins',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      '&:hover': { backgroundColor: 'var(--color-superficie-hover)' }
                    }}
                  >
                    {lang.label}
                    {language === lang.id && <IconoCheck className="w-4 h-4 text-exito-500" />}
                  </MenuItem>
                ))}
              </Menu>

              {/* SECCIÓN DE ACCESIBILIDAD Y NARRADOR */}
              <div className="px-4 py-2 mt-1">
                {/* Interruptor del Narrador */}
                <MenuItem
                  onClick={toggleNarrador}
                  sx={{
                    borderRadius: '12px',
                    minHeight: '40px',
                    padding: '0 8px',
                    margin: '0 -8px 8px -8px',
                    fontFamily: 'Poppins',
                    color: 'var(--color-texto)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    '&:hover': { backgroundColor: 'var(--color-superficie-hover)' }
                  }}
                >
                  <div className="flex items-center">
                    <span className="w-5 h-5 mr-3 text-center leading-5 text-base" aria-hidden="true">🗣️</span>
                    <span className="text-sm">{t('narrador')}</span>
                  </div>
                  <div
                    className={`w-8 h-4 rounded-full relative transition-colors ${narradorActive ? 'bg-sorvired-500' : 'bg-gray-600'}`}
                  >
                    <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${narradorActive ? 'translate-x-4' : 'translate-x-0'}`} />
                  </div>
                </MenuItem>

                {/* Modos de Daltonismo */}
                <p className="text-[10px] font-bold uppercase tracking-wider mb-2 opacity-50" style={{ color: 'var(--color-texto-secundario)' }}>
                  {t('accesibilidad')}
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {[
                    { id: 'normal', label: t('normal') },
                    { id: 'protanopia', label: t('rojo') },
                    { id: 'deuteranopia', label: t('verde') },
                    { id: 'tritanopia', label: t('azul') }
                  ].map((modo) => (
                    <button
                      key={modo.id}
                      onClick={() => cambiarDaltonismo(modo.id)}
                      className={`text-[11px] py-1.5 px-2 rounded-md transition-all border-none cursor-pointer ${daltonismo === modo.id ? 'bg-sorvired-500 text-white shadow-md' : 'bg-white/5 text-gray-400 hover:bg-white/10'
                        }`}
                      style={{
                        backgroundColor: daltonismo === modo.id ? 'var(--color-brand)' : 'var(--color-fondo-secundario)',
                        color: daltonismo === modo.id ? '#fff' : 'var(--color-texto-secundario)'
                      }}
                    >
                      {modo.label}
                    </button>
                  ))}
                </div>
              </div>

              <Divider sx={{ borderColor: 'var(--color-borde)', margin: '8px 0' }} />

              {/* SELECTOR DE TEMA (CLARO/OSCURO) */}
              <MenuItem
                onClick={() => { toggleTema(); }}
                sx={{
                  borderRadius: '12px',
                  minHeight: '48px',
                  margin: '4px 0',
                  fontFamily: 'Poppins',
                  color: 'var(--color-texto)',
                  '&:hover': { backgroundColor: 'var(--color-superficie-hover)' }
                }}
              >
                {mounted && (
                  <>
                    {theme === 'dark' ? (
                      <IconoSol className="w-5 h-5 mr-3 text-yellow-400" />
                    ) : (
                      <IconoLuna className="w-5 h-5 mr-3 text-sorvired-400" />
                    )}
                    {theme === 'dark' ? t('claro') : t('oscuro')}
                  </>
                )}
              </MenuItem>

              <Divider sx={{ borderColor: 'var(--color-borde)', margin: '4px 0' }} />

              {/* OPCIÓN: CERRAR SESIÓN */}
              <MenuItem
                onClick={() => cerrarSesion(popupState)}
                sx={{
                  borderRadius: '12px',
                  minHeight: '48px',
                  margin: '4px 0',
                  fontFamily: 'Poppins',
                  color: '#DC2626',
                  '&:hover': { backgroundColor: 'rgba(220,38,38,0.1)' }
                }}
              >
                <IconoLogout className="w-5 h-5 mr-3 text-peligro-500" />
                {t('cerrar_sesion')}
              </MenuItem>
            </Menu>
          </>
        )}
      </PopupState>
    )
  } else {
    // ESTADO: USUARIO NO AUTENTICADO (Mostrar botones de entrar/registro)
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="min-h-touch flex items-center px-4 rounded-xl text-gray-300 hover:text-white hover:bg-white/10 font-medium transition-all text-sm"
          aria-label={t('entrar')}
        >
          {t('entrar')}
        </Link>
        <Link
          href="/registro"
          className="btn-accesible btn-primario text-sm"
          aria-label={t('registrarse')}
        >
          {t('registrarse')}
        </Link>
      </div>
    )
  }
}
