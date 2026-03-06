import { useEffect, useRef } from 'react';

/**
 * ICONO DE ALERTA (SVG)
 */
function IconoError({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
        </svg>
    );
}

/**
 * COMPONENTE DE MENSAJE DE ERROR
 * Muestra alertas temporales en rojo que desaparecen automáticamente tras unos segundos.
 */
function MensajeError({ mensaje, setMensaje }) {
    var timeout = useRef(null);

    // Efecto para ocultar el mensaje automáticamente después de 4 segundos
    useEffect(() => {
        if (mensaje) {
            if (timeout.current) clearTimeout(timeout.current);
            timeout.current = setTimeout(() => {
                setMensaje(null);
            }, 4000);
        }
    }, [mensaje]);

    if (!mensaje) return null;

    return (
        <div
            className="flex items-center gap-3 rounded-xl px-4 py-3 my-3 border animate-entrada"
            style={{
                backgroundColor: 'rgba(220, 38, 38, 0.08)',
                borderColor: 'rgba(220, 38, 38, 0.3)',
                color: '#DC2626',
            }}
            role="alert"
            aria-live="assertive" // Leído inmediatamente por lectores de pantalla
        >
            <IconoError className="w-5 h-5 flex-shrink-0" />
            <p className="m-0 text-sm font-medium">{mensaje}</p>
            <button
                onClick={() => setMensaje(null)}
                className="ml-auto w-8 h-8 flex items-center justify-center rounded-lg border-none bg-transparent cursor-pointer"
                style={{ color: '#DC2626' }}
                aria-label="Cerrar mensaje de error"
            >
                ✕
            </button>
        </div>
    );
}

export default MensajeError;