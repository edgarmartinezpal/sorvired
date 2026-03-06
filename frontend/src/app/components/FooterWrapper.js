import { useLanguage } from '../../contexts/LanguageContext'

/**
 * COMPONENTE PIE DE PÁGINA (Footer)
 * Muestra información de autoría y el mensaje legal/informativo traducido.
 */
export default function FooterWrapper() {
    const { t } = useLanguage()

    return (
        <footer
            className="w-full py-6 px-4 text-center border-t"
            style={{
                backgroundColor: 'var(--color-fondo-secundario)',
                borderColor: 'var(--color-borde)',
                color: 'var(--color-texto-secundario)',
            }}
            role="contentinfo" // Rol semántico para accesibilidad
            aria-label="Pie de página"
        >
            {/* Créditos del desarrollador */}
            <p className="text-sm font-medium">
                Edgar Martínez Palacios, 2DAM
            </p>

            {/* Texto informativo traducido según el idioma seleccionado */}
            <p className="text-xs mt-1 opacity-70">
                SorviRed — {t('pie_pagina')}
            </p>
        </footer>
    )
}
