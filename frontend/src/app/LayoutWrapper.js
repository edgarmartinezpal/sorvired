'use client'

import { ThemeProvider } from 'next-themes'
import { usePathname } from 'next/navigation'
import NavbarWrapper from './components/NavbarWrapper'
import SidebarWrapper from './components/SidebarWrapper'
import FooterWrapper from './components/FooterWrapper'
import { UserProvider, useUser } from './components/UserProvider'
import { LanguageProvider, useLanguage } from '../contexts/LanguageContext'

const rutasSinSidebar = ['/login', '/registro', '/publicar']

function BannerBloqueado() {
  const { usuario } = useUser()
  const { t } = useLanguage()

  if (!usuario || !usuario.bloqueadoMod) return null

  return (
    <div className="fixed top-[72px] left-0 right-0 z-[40] bg-peligro-600 text-white py-2 px-4 shadow-lg text-center font-bold flex items-center justify-center gap-2 border-b border-peligro-700">
      <span>🚫</span>
      <span className="text-sm">
        {t('mensaje_bloqueado_mod') || 'Estás bloqueado por moderación. No puedes interaccionar con nada, solo leer.'}
      </span>
    </div>
  )
}

export default function LayoutWrapper({ children }) {
  const pathname = usePathname()
  const mostrarSidebar = !rutasSinSidebar.includes(pathname)

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <LanguageProvider>
        <UserProvider>
          <div className="min-h-screen flex flex-col">
            <NavbarWrapper />
            <BannerBloqueado />

            <div className="flex flex-1 mt-[72px]">
              {/* Sidebar: visible en desktop, oculto en móvil y en ciertas rutas */}
              {mostrarSidebar && (
                <div className="hidden lg:block flex-shrink-0">
                  <SidebarWrapper />
                </div>
              )}

              {/* Contenido principal */}
              <main
                className="flex-1 min-w-0"
                role="main"
                aria-label="Contenido principal"
              >
                {children}
              </main>
            </div>

            <FooterWrapper />
          </div>
        </UserProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}
