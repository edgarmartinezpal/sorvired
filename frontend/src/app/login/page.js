'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '../components/UserProvider'
import LoginModal from '../../componentes/autenticacion/LoginModal.jsx'

export default function LoginPage() {
  const { usuario, loading } = useUser()
  const router = useRouter()

  useEffect(() => {
    if (!loading && usuario) {
      router.push('/')
    }
  }, [usuario, loading, router])

  if (loading || usuario) return null

  return (
    <div className="flex items-center justify-center min-h-[70vh] px-4">
      <LoginModal />
    </div>
  )
}
