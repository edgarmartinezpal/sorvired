'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import Avatar from './Avatar'
import { useUser } from './UserProvider'
import { useLanguage } from '../../contexts/LanguageContext'

// === ICONOS SVG PARA LA BARRA LATERAL ===
// Se definen como componentes locales para mantener el archivo autocontenido.

function IconoInicio({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />
            <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15.75a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-4.5a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.432z" />
        </svg>
    )
}

function IconoExplorar({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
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

function IconoAjustes({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M11.078 2.25c-.917 0-1.699.663-1.85 1.567L9.05 4.889c-.02.12-.115.26-.297.348a7.493 7.493 0 00-.986.57c-.166.115-.334.126-.45.083L6.3 5.508a1.875 1.875 0 00-2.282.819l-.922 1.597a1.875 1.875 0 00.432 2.385l.84.692c.095.078.17.229.154.43a7.598 7.598 0 000 1.139c.015.2-.059.352-.153.43l-.841.692a1.875 1.875 0 00-.432 2.385l.922 1.597a1.875 1.875 0 002.282.818l1.019-.382c.115-.043.283-.031.45.082.312.214.641.405.985.57.182.088.277.228.297.35l.178 1.071c.151.904.933 1.567 1.85 1.567h1.844c.916 0 1.699-.663 1.85-1.567l.178-1.072c.02-.12.114-.26.297-.349.344-.165.673-.356.985-.57.167-.114.335-.125.45-.082l1.02.382a1.875 1.875 0 002.28-.819l.923-1.597a1.875 1.875 0 00-.432-2.385l-.84-.692c-.095-.078-.17-.229-.154-.43a7.614 7.614 0 000-1.139c-.016-.2.059-.352.153-.43l.84-.692c.708-.582.891-1.59.433-2.385l-.922-1.597a1.875 1.875 0 00-2.282-.818l-1.02.382c-.114.043-.282.031-.449-.083a7.49 7.49 0 00-.985-.57c-.183-.087-.277-.227-.297-.348l-.179-1.072a1.875 1.875 0 00-1.85-1.567h-1.843zM12 15.75a3.75 3.75 0 100-7.5 3.75 3.75 0 000 7.5z" clipRule="evenodd" />
        </svg>
    )
}

function IconoContraer({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
    )
}

function IconoExpandir({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
    )
}

/**
 * COMPONENTE SIDEBAR (Barra Lateral)
 * Proporciona una navegación secundaria persistente en el lateral izquierdo.
 * Permite contraerse para ahorrar espacio en pantalla.
 */
export default function SidebarWrapper() {
    const { t } = useLanguage()
    const [contraido, setContraido] = useState(false)
    const { usuario } = useUser()

    // Verificación de restricciones (bloqueos)
    const esBloqueadoModYo = usuario && usuario.bloqueadoMod && !(usuario.rols?.includes('mod') || usuario.rols?.includes('admin') || usuario.rols?.includes('creador'))
    const pathname = usePathname()

    // Definición de las opciones de navegación principales
    const enlaces = [
        { href: '/', label: t('inicio'), icono: IconoInicio, color: '#1A56DB' },
        { href: '/explorar', label: t('explorar'), icono: IconoExplorar, color: '#7C3AED' },
        { href: '/mensajes', label: t('mensajes'), icono: IconoMensajes, color: '#059669' },
        { href: '/notificaciones', label: t('notificaciones'), icono: IconoNotificaciones, color: '#D97706' },
        { href: '/dashboard', label: t('ajustes'), icono: IconoAjustes, color: '#DC2626' },
    ]

    const enlaceActivo = (href) => pathname === href

    return (
        <aside
            className={`sticky top-[72px] h-[calc(100vh-72px)] flex flex-col transition-all duration-300 ease-in-out border-r ${contraido ? 'w-[72px]' : 'w-[280px]'
                }`}
            style={{
                backgroundColor: 'var(--color-sidebar)',
                borderColor: 'var(--color-borde)'
            }}
            role="complementary"
            aria-label="Barra lateral"
        >
            {/* BOTÓN PARA CONTROLAR EL ESTADO CONTRAÍDO/EXPANDIDO */}
            <div className="flex justify-end p-2">
                <button
                    onClick={() => setContraido(!contraido)}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer border-none"
                    style={{
                        backgroundColor: 'transparent',
                        color: 'var(--color-texto-secundario)'
                    }}
                    onMouseEnter={(e) => e.target.style.backgroundColor = 'var(--color-sidebar-hover)'}
                    onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                    aria-label={contraido ? 'Expandir barra lateral' : 'Contraer barra lateral'}
                >
                    {contraido ? (
                        <IconoExpandir className="w-5 h-5" />
                    ) : (
                        <IconoContraer className="w-5 h-5" />
                    )}
                </button>
            </div>

            {/* RESUMEN DEL PERFIL DEL USUARIO (Solo si está expandido) */}
            {usuario && !contraido && (
                <div className="px-4 pb-4 border-b" style={{ borderColor: 'var(--color-borde)' }}>
                    <div className="flex items-center gap-3">
                        <Avatar
                            src={usuario.avatar}
                            alt={`Avatar de ${usuario.nombre}`}
                            className="w-12 h-12 rounded-full object-cover border-2 border-sorvired-500/30 flex-shrink-0"
                        />
                        <div className="min-w-0">
                            <p className="font-semibold text-sm truncate" style={{ color: 'var(--color-texto)' }}>
                                {usuario.nombre}
                            </p>
                            {usuario.bio && (
                                <p className="text-xs truncate" style={{ color: 'var(--color-texto-secundario)' }}>
                                    {usuario.bio}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* AVATAR SIMPLIFICADO (Solo si está contraído) */}
            {usuario && contraido && (
                <div className="flex justify-center pb-3 border-b" style={{ borderColor: 'var(--color-borde)' }}>
                    <Avatar
                        src={usuario.avatar}
                        alt={`Avatar de ${usuario.nombre}`}
                        className="w-10 h-10 rounded-full object-cover border-2 border-sorvired-500/30"
                    />
                </div>
            )}

            {/* LISTA DE ENLACES DE NAVEGACIÓN */}
            <nav className="flex-1 p-2 overflow-y-auto" aria-label="Navegación lateral">
                <ul className="list-none m-0 p-0 flex flex-col gap-1">
                    {enlaces.map(({ href, label, icono: Icono, color }) => {
                        const activo = enlaceActivo(href)
                        return (
                            <li key={href}>
                                <Link
                                    href={href}
                                    className={`flex items-center gap-3 rounded-xl min-h-touch transition-all duration-200 ${contraido ? 'justify-center px-2' : 'px-4'}`}
                                    style={{
                                        backgroundColor: activo ? color : 'transparent',
                                        color: activo ? '#ffffff' : color,
                                        boxShadow: activo ? `0 4px 14px ${color}55` : 'none',
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!activo) {
                                            e.currentTarget.style.backgroundColor = color
                                            e.currentTarget.style.color = '#ffffff'
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        if (!activo) {
                                            e.currentTarget.style.backgroundColor = 'transparent'
                                            e.currentTarget.style.color = color
                                        }
                                    }}
                                    aria-label={label}
                                    aria-current={activo ? 'page' : undefined}
                                    title={contraido ? label : undefined}
                                >
                                    <Icono className="w-6 h-6 flex-shrink-0" />
                                    {!contraido && <span className="font-semibold text-base">{label}</span>}
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            </nav>
        </aside>
    )
}
