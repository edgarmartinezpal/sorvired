'use client';

import { useState, useEffect } from 'react';
import { ThreeDot } from 'react-loading-indicators';

/**
 * PANTALLA DE CARGA GLOBAL
 * Overlay que bloquea la pantalla y muestra un spinner mientras se procesan datos
 * o se cargan secciones críticas.
 */
function PantallaCarga({ mostrar, fondoTransparente }) {
    // Estado para asegurar que el componente solo intenta renderizar en el cliente
    const [montado, setMontado] = useState(false);

    useEffect(() => {
        setMontado(true);
    }, []);

    if (!mostrar) {
        return null;
    }

    return (
        <div className={`w-screen h-screen flex justify-center items-center ${fondoTransparente ? 'bg-transparent' : 'bg-[#3a3a3a]'} z-[100000] overflow-hidden fixed top-0 left-0`}>
            {/* Solo renderizamos el indicador animado una vez montado para evitar desajustes de hidratación */}
            {montado && (
                <ThreeDot variant="bounce" color="#fff" size="medium" text="Cargando..." textColor="" />
            )}
        </div>
    );
}

export default PantallaCarga;