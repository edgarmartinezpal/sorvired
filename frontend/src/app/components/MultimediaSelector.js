'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'

/**
 * COMPONENTE SELECTOR DE MULTIMEDIA
 * Gestiona la selección, previsualización y eliminación de archivos (imágenes, vídeos, audio)
 * antes de que sean publicados.
 */
export default function MultimediaSelector({ archivos, setArchivos, maxArchivos = 4 }) {
    const fileInputRef = useRef(null)

    /**
     * Maneja la selección de nuevos archivos desde el sistema de archivos del usuario.
     */
    const handleFileChange = (e) => {
        const files = Array.from(e.target.files)
        const total = archivos.length + files.length

        // Validación de límite máximo de archivos permitidos
        if (total > maxArchivos) {
            alert(`Solo puedes subir un máximo de ${maxArchivos} archivos.`)
            return
        }

        // Creamos objetos de previsualización temporales (Blob URLs)
        const nuevosArchivos = files.map(file => ({
            file,
            preview: URL.createObjectURL(file), // Crea una URL que el navegador puede usar en <img> o <video>
            tipo: file.type.startsWith('image/') ? 'imagen' :
                file.type.startsWith('video/') ? 'video' :
                    file.type.startsWith('audio/') ? 'audio' : 'otro'
        }))

        // Añadimos los nuevos archivos al estado existente
        setArchivos(prev => [...prev, ...nuevosArchivos])
        e.target.value = '' // Reseteamos el input para permitir volver a seleccionar el mismo archivo si se desea
    }

    /**
     * Elimina un archivo seleccionado y libera la memoria de su URL de previsualización.
     */
    const removerArchivo = (index) => {
        setArchivos(prev => {
            const nuevo = [...prev]
            // IMPORTANTE: Revocar la URL para evitar fugas de memoria (memory leaks)
            URL.revokeObjectURL(nuevo[index].preview)
            nuevo.splice(index, 1)
            return nuevo
        })
    }

    return (
        <div className="flex flex-col gap-2">
            {/* VISTA PREVIA DE ARCHIVOS SELECCIONADOS */}
            {archivos.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2 p-2 rounded-xl bg-black/5" style={{ backgroundColor: 'var(--color-fondo-secundario)' }}>
                    {archivos.map((arc, idx) => (
                        <div key={idx} className="relative w-16 h-16 group border shadow-sm rounded-lg" style={{ borderColor: 'var(--color-borde)' }}>
                            <div className="w-full h-full rounded-lg overflow-hidden">
                                {arc.tipo === 'imagen' && (
                                    <Image src={arc.preview} alt="Previsualización" fill className="object-cover" />
                                )}
                                {arc.tipo === 'video' && (
                                    <video src={arc.preview} className="w-full h-full object-cover" />
                                )}
                                {arc.tipo === 'audio' && (
                                    <div className="w-full h-full flex items-center justify-center bg-blue-100 text-blue-600">
                                        <span className="text-xl">🎵</span>
                                    </div>
                                )}
                                {arc.tipo === 'otro' && (
                                    <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-600">
                                        <span className="text-xl">📄</span>
                                    </div>
                                )}
                            </div>
                            {/* Botón para quitar el archivo */}
                            <button
                                type="button"
                                onClick={() => removerArchivo(idx)}
                                className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] border-none cursor-pointer shadow-md transform hover:scale-110 transition-transform z-10"
                                aria-label="Eliminar"
                            >
                                ✕
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* BOTÓN PARA ABRIR EL SELECTOR DE ARCHIVOS */}
            <div className="flex items-center">
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*,video/*,audio/*"
                    multiple // Permite elegir varios a la vez
                    className="hidden" // El input real está oculto por diseño
                />
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center justify-center w-10 h-10 rounded-xl transition-all cursor-pointer p-0 border-none bg-black/5 hover:bg-black/10"
                    style={{ backgroundColor: 'var(--color-fondo-secundario)', color: 'var(--color-texto-secundario)' }}
                    title="Adjuntar multimedia"
                    disabled={archivos.length >= maxArchivos}
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                </button>
            </div>
        </div>
    )
}
