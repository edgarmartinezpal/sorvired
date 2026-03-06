'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import translations from '../locales/translations.json'

// CREACIÓN DEL CONTEXTO DE IDIOMA Y ACCESIBILIDAD
const LanguageContext = createContext()

/**
 * PROVEEDOR DE IDIOMA (LanguageProvider)
 * Gestiona el estado global de las traducciones y las herramientas de accesibilidad (Narrador).
 */
export function LanguageProvider({ children }) {
    const [language, setLanguage] = useState('es')
    const [mounted, setMounted] = useState(false)
    const [narradorActive, setNarradorActive] = useState(false)

    // Inicialización: Cargar preferencias guardadas en el navegador
    useEffect(() => {
        const savedLang = localStorage.getItem('language') || 'es'
        setLanguage(savedLang)
        const savedNarrador = localStorage.getItem('narrador') === 'true'
        setNarradorActive(savedNarrador)
        setMounted(true)
    }, [])

    /**
     * Cambia el idioma de la aplicación y lo persiste en local.
     */
    const changeLanguage = (lang) => {
        setLanguage(lang)
        localStorage.setItem('language', lang)
    }

    /**
     * Activa o desactiva el lector de pantalla por mouse-over.
     */
    const toggleNarrador = () => {
        const newValue = !narradorActive
        setNarradorActive(newValue)
        localStorage.setItem('narrador', newValue)
        if (!newValue) window.speechSynthesis.cancel() // Detener voz si se apaga
    }

    /**
     * LÓGICA DEL NARRADOR (ACCESIBILIDAD)
     * Utiliza la API de síntesis de voz del navegador para leer elementos al pasar el ratón.
     */
    useEffect(() => {
        if (!narradorActive || !mounted) return

        let lastText = ''

        const handleMouseOver = (e) => {
            // Identificar si el elemento bajo el ratón es relevante para ser leído
            const target = e.target.closest('button, a, [role="button"], p, h1, h2, h3, h4, h5, h6, span, input, textarea, label')
            if (!target) return

            // Prioridad de lectura: aria-label > placeholder > title > innerText > valor input
            const textToSpeak = target.getAttribute('aria-label') ||
                target.placeholder ||
                target.title ||
                target.innerText ||
                (target.tagName === 'INPUT' ? target.value : '') ||
                ''

            const cleanText = textToSpeak.trim()
            // Evitar repeticiones inmediatas del mismo texto
            if (!cleanText || cleanText === lastText) return

            window.speechSynthesis.cancel() // Cancelar lecturas anteriores
            lastText = cleanText

            const utterance = new SpeechSynthesisUtterance(cleanText)

            // Mapeo de locales para la voz de síntesis
            const voiceLocales = {
                es: 'es-ES',
                en: 'en-US',
                zh: 'zh-CN',
                ja: 'ja-JP',
                ru: 'ru-RU'
            }
            utterance.lang = voiceLocales[language] || 'es-ES'
            utterance.rate = 1.0
            utterance.volume = 1.0
            window.speechSynthesis.speak(utterance)
        }

        window.addEventListener('mouseover', handleMouseOver)
        return () => {
            window.removeEventListener('mouseover', handleMouseOver)
            window.speechSynthesis.cancel()
        }
    }, [narradorActive, language, mounted])

    /**
     * FUNCIÓN DE TRADUCCIÓN (t)
     * Busca una clave en el archivo JSON de traducciones y soporta inyección de variables.
     * Ejemplo: t('bienvenida', { nombre: 'Juan' }) -> "Bienvenido, Juan"
     */
    const t = (key, variables = {}) => {
        let text = translations[language]?.[key] || key
        Object.entries(variables).forEach(([vKey, vVal]) => {
            text = text.replace(new RegExp(`{${vKey}}`, 'g'), vVal)
        })
        return text
    }

    return (
        <LanguageContext.Provider value={{ language, changeLanguage, t, mounted, narradorActive, toggleNarrador }}>
            {children}
        </LanguageContext.Provider>
    )
}

/**
 * Hook personalizado para acceder fácilmente al contexto de traducción.
 */
export const useLanguage = () => {
    const context = useContext(LanguageContext)
    if (!context) {
        throw new Error('useLanguage debe ser usado dentro de un LanguageProvider')
    }
    return context
}
