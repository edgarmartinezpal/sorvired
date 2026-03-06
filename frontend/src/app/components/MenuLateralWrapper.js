'use client'

import Link from 'next/link'

/**
 * ICONOS SVG LOCALES PARA EL DASHBOARD
 */
function IconoConfiguracion({ className }) {
    return (
        <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M259.1 73.5C262.1 58.7 275.2 48 290.4 48L350.2 48C365.4 48 378.5 58.7 381.5 73.5L396 143.5C410.1 149.5 423.3 157.2 435.3 166.3L503.1 143.8C517.5 139 533.3 145 540.9 158.2L570.8 210C578.4 223.2 575.7 239.8 564.3 249.9L511 297.3C511.9 304.7 512.3 312.3 512.3 320C512.3 327.7 511.8 335.3 511 342.7L564.4 390.2C575.8 400.3 578.4 417 570.9 430.1L541 481.9C533.4 495 517.6 501.1 503.2 496.3L435.4 473.8C423.3 482.9 410.1 490.5 396.1 496.6L381.7 566.5C378.6 581.4 365.5 592 350.4 592L290.6 592C275.4 592 262.3 581.3 259.3 566.5L244.9 496.6C230.8 490.6 217.7 482.9 205.6 473.8L137.5 496.3C123.1 501.1 107.3 495.1 99.7 481.9L69.8 430.1C62.2 416.9 64.9 400.3 76.3 390.2L129.7 342.7C128.8 335.3 128.4 327.7 128.4 320C128.4 312.3 128.9 304.7 129.7 297.3L76.3 249.8C64.9 239.7 62.3 223 69.8 209.9L99.7 158.1C107.3 144.9 123.1 138.9 137.5 143.7L205.3 166.2C217.4 157.1 230.6 149.5 244.6 143.4L259.1 73.5zM320.3 400C364.5 399.8 400.2 363.9 400 319.7C399.8 275.5 363.9 239.8 319.7 240C275.5 240.2 239.8 276.1 240 320.3C240.2 364.5 276.1 400.2 320.3 400z" /></svg>
    )
}

function IconoPreferencias({ className }) {
    return (
        <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M341.5 45.1C337.4 37.1 329.1 32 320.1 32C311.1 32 302.8 37.1 298.7 45.1L225.1 189.3L65.2 214.7C56.3 216.1 48.9 222.4 46.1 231C43.3 239.6 45.6 249 51.9 255.4L166.3 369.9L141.1 529.8C139.7 538.7 143.4 547.7 150.7 553C158 558.3 167.6 559.1 175.7 555L320.1 481.6L464.4 555C472.4 559.1 482.1 558.3 489.4 553C496.7 547.7 500.4 538.8 499 529.8L473.7 369.9L588.1 255.4C594.5 249 596.7 239.6 593.9 231C591.1 222.4 583.8 216.1 574.8 214.7L415 189.3L341.5 45.1z" /></svg>
    )
}

/**
 * COMPONENTE MENU LATERAL DASHBOARD
 * Proporciona acceso a las opciones del panel de control del usuario.
 * @param {boolean} mobile - Si es true, ajusta el ancho y márgenes para vistas móviles.
 */
export default function MenuLateralWrapper({ mobile = false }) {
    return (
        <div className={`${mobile ? 'w-full mt-[30px]' : 'w-[300px]'} h-full overflow-y-auto bg-[#272727] p-5 box-border flex flex-col fill-white`}>
            {/* Título del panel secundario */}
            <h2 className="text-white m-0 mb-6 uppercase tracking-wider">Dashboard</h2>

            <div className="flex flex-col gap-2.5 text-white items-center justify-center">
                <ul className="list-none p-0 m-0 w-full flex flex-col gap-[15px]">
                    {/* Enlace a Configuración del Perfil */}
                    <li className="p-0 m-0 w-full">
                        <Link
                            href="/dashboard/config"
                            className="text-white no-underline px-5 py-3 bg-[#444] rounded-xl w-full flex box-border items-center transition-colors hover:bg-[#555]"
                        >
                            <IconoConfiguracion className="w-5 h-5 mr-3 fill-white" />
                            <span>Configuración</span>
                        </Link>
                    </li>
                    {/* Enlace a Preferencias (Redirige a inicio temporalmente) */}
                    <li className="p-0 m-0 w-full">
                        <Link
                            href="/"
                            className="text-white no-underline px-5 py-3 bg-[#444] rounded-xl w-full flex box-border items-center transition-colors hover:bg-[#555]"
                        >
                            <IconoPreferencias className="w-5 h-5 mr-3 fill-white" />
                            <span>Preferencias</span>
                        </Link>
                    </li>
                </ul>
            </div>
        </div>
    )
}

