import { useRef } from "react";

/**
 * BARRA DE "CAMBIOS SIN GUARDAR"
 * Se muestra en la parte inferior de la pantalla cuando el usuario modifica ajustes
 * pero aún no los ha persistido en la base de datos.
 */
function BarraGuardarCambios({ mostrarBarraGuardarCambios, setMostrarBarraGuardarCambios, onGuardarCambios, onDescartarCambios }) {

    // Cooldown para evitar que el usuario pulse repetidamente los botones muy rápido
    let cooldown = useRef(Date.now());

    function descartarCambios() {
        if (Date.now() - cooldown.current < 2000) return;
        setMostrarBarraGuardarCambios(false);
        cooldown.current = Date.now();
        onDescartarCambios();
    }

    function guardarCambios() {
        if (Date.now() - cooldown.current < 2000) return;
        setMostrarBarraGuardarCambios(false);
        cooldown.current = Date.now();
        onGuardarCambios();
    }

    return (
        <div className="flex justify-center items-center">
            {/* Contenedor flotante con animación de entrada desde abajo */}
            <div className={`flex h-[60px] bg-black justify-between items-center font-['Poppins',sans-serif] px-5 py-1 rounded fixed w-[700px] shadow-[0_4px_6px_rgba(0,0,0,0.1)] z-[9999] box-border mb-0 transition-all duration-500 ease-in-out ${mostrarBarraGuardarCambios ? 'bottom-5' : '-bottom-[100px]'}`}>
                <p className="m-0 text-white">Tienes cambios sin guardar</p>

                <div className="flex gap-2.5 mb-0">
                    <button
                        onClick={descartarCambios}
                        className="bg-transparent text-[#8ca0fa] px-2.5 py-1 border-none rounded cursor-pointer text-sm font-bold transition-colors duration-300 ease-in-out font-['Poppins',sans-serif] hover:text-[#6b7fda] hover:underline"
                    >
                        Descartar Cambios
                    </button>
                    <button
                        onClick={guardarCambios}
                        className="bg-[#00863a] text-white px-2.5 py-1 border-none rounded cursor-pointer text-sm font-bold transition-colors duration-300 ease-in-out font-['Poppins',sans-serif] hover:bg-[#00662b]"
                    >
                        Guardar Cambios
                    </button>
                </div>
            </div>
        </div>
    );
}

export default BarraGuardarCambios;
