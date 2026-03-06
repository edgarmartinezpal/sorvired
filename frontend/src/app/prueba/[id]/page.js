'use client'

import { useParams } from 'next/navigation'

export default function PruebaPage() {
    // Como la página está envuelta en un client component (LayoutWrapper),
    // necesitamos usar useParams para acceder a los parámetros
    const params = useParams()
    const { id } = params
    
    return (
        <div className="mt-[60px] p-5">
            <h1>Prueba ID: {id}</h1>
            <p>URL: /prueba/{id}</p>
            <p>Hola {id}</p>
        </div>
    )
}