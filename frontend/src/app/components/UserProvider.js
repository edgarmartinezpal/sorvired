'use client'

import { createContext, useContext, useState, useEffect } from 'react'
import PantallaCarga from '../../componentes/control/PantallaCarga.jsx'
import useSWR from 'swr'

// CREACIÓN DEL CONTEXTO DE USUARIO
const UserContext = createContext()

/**
 * FUNCIÓN FETCH PARA SWR
 * Obtiene los datos del usuario autenticado enviando el token JWT en la cabecera.
 * Si el token es inválido (401), limpia el almacenamiento para forzar re-login.
 */
const fetcher = async (url) => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token')
  if (!token) return null

  const res = await fetch(url, {
    headers: { 'Authorization': `Bearer ${token}` }
  })

  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('token')
      sessionStorage.removeItem('token')
    }
    return null
  }
  return res.json()
}

/**
 * Hook personalizado para acceder a los datos del usuario en cualquier parte de la App.
 */
export function useUser() {
  return useContext(UserContext)
}

/**
 * PROVEEDOR DE DATOS DE USUARIO (UserProvider)
 * Se encarga de mantener la sesión activa, cargar los datos del perfil y 
 * manejar los estados de carga globales de la aplicación.
 */
export function UserProvider({ children }) {
  // SWR maneja el caché y la revalidación automática de los datos del usuario
  const { data: usuario, error, mutate, isLoading } = useSWR('/api/usuarios/yo', fetcher, {
    revalidateOnFocus: false, // No revalidar cada vez que la pestaña gana foco
    shouldRetryOnError: false
  })

  // Control de montaje para evitar problemas de hidratación entre servidor y cliente
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  // Mostrar pantalla de carga hasta que el usuario esté listo o se confirme que no hay sesión
  if (isLoading || !mounted) {
    return <PantallaCarga mostrar={true} />
  }

  return (
    <UserContext.Provider value={{
      usuario,
      setUsuario: mutate, // Permite actualizar los datos del usuario localmente
      loading: isLoading,
      cargando: isLoading
    }}>
      {children}
    </UserContext.Provider>
  )
}

