/**
 * FORMATEADOR DE TIEMPO RELATIVO
 * Transforma una fecha absoluta en una cadena legible basada en la cercanía al presente.
 * Utiliza el sistema de traducción 't' para soportar internacionalización.
 * 
 * @param {string|Date} fecha - La fecha antigua a comparar.
 * @param {Function} t - Función de traducción del contexto de idioma.
 * @returns {string} Ej: "hace 5 minutos"
 */
export function tiempoRelativo(fecha, t) {
    if (!t) return '...'

    const ahora = new Date()
    const entonces = new Date(fecha)
    const diffMs = ahora - entonces

    // Cálculo de unidades de tiempo
    const diffSegundos = Math.floor(diffMs / 1000)
    const diffMinutos = Math.floor(diffSegundos / 60)
    const diffHoras = Math.floor(diffMinutos / 60)
    const diffDias = Math.floor(diffHoras / 24)
    const diffSemanas = Math.floor(diffDias / 7)
    const diffMeses = Math.floor(diffDias / 30)
    const diffAnios = Math.floor(diffDias / 365)

    // Retorno basado en el umbral de tiempo
    if (diffSegundos < 60) return t('ahora_mismo')
    if (diffMinutos === 1) return t('hace_min', { num: 1 })
    if (diffMinutos < 60) return t('hace_min', { num: diffMinutos })

    if (diffHoras === 1) return t('hace_h', { num: 1 })
    if (diffHoras < 24) return t('hace_h', { num: diffHoras })

    if (diffDias === 1) return t('hace_dias', { num: 1 })
    if (diffDias < 7) return t('hace_dias', { num: diffDias })

    // Simplificación de fechas largas (semanas, meses, años se expresan en días o se escalan)
    if (diffSemanas === 1) return t('hace_dias', { num: 7 })
    if (diffSemanas < 5) return t('hace_dias', { num: diffDias })

    if (diffMeses === 1) return t('hace_dias', { num: 30 })
    if (diffMeses < 12) return t('hace_dias', { num: diffDias })

    if (diffAnios === 1) return t('hace_dias', { num: 365 })

    return t('hace_dias', { num: diffDias })
}
