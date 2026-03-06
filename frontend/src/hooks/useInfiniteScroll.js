'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

/**
 * HOOK DE SCROLL INFINITO
 * Detecta cuando el usuario llega al final de una lista para cargar más contenido automáticamente.
 * Utiliza la API moderna de IntersectionObserver para optimizar el rendimiento.
 * 
 * @param {Function} fetchMas - Función asíncrona que solicita los siguientes datos a la API.
 * @param {boolean} hayMas - Bandera que indica si el servidor tiene todavía más datos pendientes.
 */
export function useInfiniteScroll(fetchMas, hayMas) {
    const [cargando, setCargando] = useState(false)
    const observerRef = useRef(null)

    /**
     * REFERENCIA AL ÚLTIMO ELEMENTO
     * Se asigna al último ítem renderizado en la lista para que el observador lo vigile.
     */
    const ultimoElementoRef = useCallback((node) => {
        if (cargando) return // Evitar múltiples peticiones si ya hay una en curso

        if (observerRef.current) observerRef.current.disconnect()

        observerRef.current = new IntersectionObserver((entries) => {
            // Si el nodo es visible en pantalla y hay más datos, cargar.
            if (entries[0].isIntersecting && hayMas && !cargando) {
                setCargando(true)
                fetchMas().finally(() => setCargando(false))
            }
        }, { threshold: 0.5 }) // Se dispara cuando el 50% del elemento es visible

        if (node) observerRef.current.observe(node)
    }, [cargando, hayMas, fetchMas])

    // Limpieza al desmontar el componente
    useEffect(() => {
        return () => {
            if (observerRef.current) observerRef.current.disconnect()
        }
    }, [])

    return { ultimoElementoRef, cargando }
}
