import { useEffect, useRef } from 'react';

/**
 * COMPONENTE DE TELÓN O FONDO OSCURO (Backdrop)
 * Crea una capa semitransparente detrás de los modales para centrar la atención en ellos
 * y permitir el cierre al hacer clic fuera del contenido.
 */
function FondoNegro({ children }) {
    const fondoRef = useRef(null);

    useEffect(() => {
        /**
         * Maneja el clic en el fondo para cerrar el modal si no se pulsa en el contenido interno.
         */
        const handleClick = (e) => {
            if (e.target === fondoRef.current) {
                //Nota: Aquí se asume que el componente padre controla la visibilidad.
                e.target.remove();
            }
        };

        if (fondoRef.current) {
            fondoRef.current.addEventListener('click', handleClick);
            return () => {
                if (fondoRef.current) {
                    fondoRef.current.removeEventListener('click', handleClick);
                }
            };
        }
    }, []);

    if (children) {
        return (
            <div
                ref={fondoRef}
                className="fixed top-0 left-0 w-screen h-screen bg-[rgba(0,0,0,0.6)] z-[1000000] flex justify-center items-center"
            >
                {children}
            </div>
        );
    } else {
        return (
            <></>
        );
    }
}

export default FondoNegro;