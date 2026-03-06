import { useState, useEffect, useCallback } from 'react';

/**
 * HOOK DE CONTROL DE SPAM
 * Gestiona un tiempo de espera (cooldown) para evitar que el usuario realice 
 * acciones repetitivas demasiado rápido o para manejar bloqueos temporales del servidor.
 * 
 * @param {number} duration Segundos que durará el bloqueo por defecto (60s).
 */
export function useSpamCooldown(duration = 60) {
    const [bloqueado, setBloqueado] = useState(false);
    const [segundos, setSegundos] = useState(0);

    // Efecto de la cuenta atrás
    useEffect(() => {
        let timer;
        if (segundos > 0) {
            timer = setInterval(() => {
                setSegundos((prev) => prev - 1);
            }, 1000);
        } else if (segundos === 0 && bloqueado) {
            // Cuando llega a cero, levantamos el bloqueo
            setBloqueado(false);
        }
        return () => clearInterval(timer);
    }, [segundos, bloqueado]);

    /**
     * Inicia el bloqueo manualmente.
     */
    const iniciarCooldown = useCallback((tiempoOverride) => {
        setBloqueado(true);
        setSegundos(tiempoOverride || duration);
    }, [duration]);

    /**
     * Verifica una respuesta HTTP. Si detecta el error 429 (Spam), activa el bloqueo.
     * @param {Response} res Respuesta de la API.
     * @returns {boolean} True si se detectó spam.
     */
    const verificarRespuesta = useCallback((res) => {
        if (res.status === 429) {
            iniciarCooldown();
            return true;
        }
        return false;
    }, [iniciarCooldown]);

    return {
        bloqueado,
        segundos,
        iniciarCooldown,
        verificarRespuesta
    };
}
