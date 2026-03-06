'use client'

import PlantillaContenidoDashboard from '../../../componentes/dashboard/PlantillaContenidoDashboard.jsx'
import { useEffect, useState, useRef } from 'react'
import BarraGuardarCambios from '../../../componentes/control/BarraGuardarCambios.jsx'
import estilos from '../../../css/global.module.css'

export default function ConfigPage() {
  return (
    <PlantillaContenidoDashboard titulo="Configuración">
      <div>
        <ConfigForm />
      </div>
    </PlantillaContenidoDashboard>
  )
}

function ConfigForm() {
  const { usuario } = useUser()
  const esBloqueadoModYo = usuario && usuario.bloqueadoMod && !(usuario.rols?.includes('mod') || usuario.rols?.includes('admin') || usuario.rols?.includes('creador'))
  const [mostrarBarraGuardarCambios, setMostrarBarraGuardarCambios] = useState(false)
  const [config, setConfig] = useState({ nombreCuenta: "", contraseña: "" })
  const configAntigua = useRef(config)

  function onGuardarCambios() {
    configAntigua.current = config
    setMostrarBarraGuardarCambios(false)
  }

  function onDescartarCambios() {
    setConfig(configAntigua.current)
    setMostrarBarraGuardarCambios(false)
  }

  useEffect(() => {
    const nombreCuenta = document.getElementById('nombreCuenta')
    const contraseña = document.getElementById('contraseña')

    if (nombreCuenta) nombreCuenta.value = config.nombreCuenta
    if (contraseña) contraseña.value = config.contraseña
    setMostrarBarraGuardarCambios(JSON.stringify(configAntigua.current) !== JSON.stringify(config))
  }, [config])

  return (
    <div className="flex gap-5 w-full max-md:flex-col">
      <div className="w-full">
        <h3 className="p-0 m-0 mb-2">Nombre de la cuenta</h3>
        <input
          type="text"
          id="nombreCuenta"
          onKeyUp={(e) => setConfig({ ...config, nombreCuenta: e.target.value })}
          className={estilos.input}
          disabled={esBloqueadoModYo}
        />
      </div>

      <div className="w-full">
        <h3 className="p-0 m-0 mb-2">Contraseña</h3>
        <input
          type="password"
          id="contraseña"
          onKeyUp={(e) => setConfig({ ...config, contraseña: e.target.value })}
          className={estilos.input}
          disabled={esBloqueadoModYo}
        />
      </div>

      {!esBloqueadoModYo && (
        <BarraGuardarCambios mostrarBarraGuardarCambios={mostrarBarraGuardarCambios} setMostrarBarraGuardarCambios={setMostrarBarraGuardarCambios} onGuardarCambios={onGuardarCambios} onDescartarCambios={onDescartarCambios} />
      )}
    </div>
  )
}

