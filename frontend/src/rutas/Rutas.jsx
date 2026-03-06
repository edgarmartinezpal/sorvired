import { createBrowserRouter, RouterProvider, Outlet, Navigate } from "react-router";
import Navbar from '../componentes/navbar/Navbar.jsx';
import { useEffect, useState, lazy, Suspense } from 'react';
import PantallaCarga from '../componentes/control/PantallaCarga.jsx';


/*
<Route index element={<Suspense fallback={<PantallaCarga mostrar={true} />}><InicioLazy /></Suspense>} />
<Route path="/dashboard" element={<PlantillaDashboard />}>
  <Route index element={<PlantillaContenidoDashboard titulo="Dashboard"><Dashboard /></PlantillaContenidoDashboard>} />
  <Route path="/dashboard/config" element={<PlantillaContenidoDashboard titulo="Configuración"><ConfiguracionDashboard /></PlantillaContenidoDashboard>} />
</ Route>
<Route path="/login" element={usuario ? <Navigate to="/" /> : <Login usuario={usuario} />} />
<Route path="/registro" element={usuario ? <Navigate to="/" /> : <Registro usuario={usuario} />} />
<Route path="*" element={<Navigate to="/" />} />
*/
const InicioLazy = lazy(() => import('../componentes/Inicio.jsx'));
const DashboardLazy = lazy(() => import('../componentes/dashboard/Dashboard.jsx'));
const ConfiguracionDashboardLazy = lazy(() => import('../componentes/dashboard/ConfiguracionDashboard.jsx'));
const PlantillaContenidoDashboardLazy = lazy(() => import('../componentes/dashboard/PlantillaContenidoDashboard.jsx'));
const LoginLazy = lazy(() => import('../componentes/autenticacion/Login.jsx'));
const RegistroLazy = lazy(() => import('../componentes/autenticacion/Registro.jsx'));
const PlantillaDashboardLazy = lazy(() => import('../componentes/dashboard/PlantillaDashboard.jsx'));

function Layout({ usuario, setUsuario }) {
  return (
    <>
      <Navbar usuario={usuario} setUsuario={setUsuario} />
      <Outlet />
    </>
  );
}

function Rutas() {
  const [mostrarPantallaCarga, setMostrarPantallaCarga] = useState(true);
  const [usuario, setUsuario] = useState(null);

  const router = createBrowserRouter([
    {
      path: "/",
      element: <Layout usuario={usuario} setUsuario={setUsuario} />,
      children: [
        {
          index: true,
          element: <Suspense fallback={<PantallaCarga fondoTransparente={true} mostrar={true} />}><InicioLazy /></Suspense>
        },
        {
          path: "dashboard",
          element: <Suspense fallback={<PantallaCarga fondoTransparente={true} mostrar={true} />}><PlantillaDashboardLazy /></Suspense>,
          children: [
            {
              index: true,
              element: <Suspense fallback={<PantallaCarga fondoTransparente={true} mostrar={true} />}><PlantillaContenidoDashboardLazy titulo="Dashboard"><DashboardLazy /></PlantillaContenidoDashboardLazy></Suspense>
            },
            {
              path: "config",
              element: <Suspense fallback={<PantallaCarga fondoTransparente={true} mostrar={true} />}><PlantillaContenidoDashboardLazy titulo="Configuración"><ConfiguracionDashboardLazy /></PlantillaContenidoDashboardLazy></Suspense>
            }
          ]
        },
        {
          path: "login",
          element: usuario ? <Navigate to="/" /> : (<Suspense fallback={<PantallaCarga fondoTransparente={true} mostrar={true} />}><LoginLazy usuario={usuario} /></Suspense>)
        },
        {
          path: "registro",
          element: usuario ? <Navigate to="/" /> : (<Suspense fallback={<PantallaCarga fondoTransparente={true} mostrar={true} />}><RegistroLazy usuario={usuario} /></Suspense>)
        },
        {
          path: "*",
          element: <Navigate to="/" />
        }
      ]
    }
  ]);

  useEffect(() => {

    /*
  // La URL de tu favicon original. Asegúrate de que esta ruta sea correcta.
  const originalFaviconUrl = '/sorvired-logo.png'; // O '/favicon.png'

  // La URL de tu favicon original
  const originalFavicon = new Image();
  originalFavicon.src = originalFaviconUrl;

  // Se carga la imagen del favicon original para poder dibujarla.
  originalFavicon.onload = () => {
      // Llama a la función principal para actualizar el favicon.
      updateFavicon(22);
  };

  // Función para generar y actualizar el favicon
  function updateFavicon(messageCount) {
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;

      const ctx = canvas.getContext('2d');

      // 1. Dibuja el favicon original como fondo
      ctx.drawImage(originalFavicon, 0, 0, 32, 32);

      // 2. Dibuja el círculo con el número si hay mensajes
      if (messageCount > 0) {
          const badgeSize = 20;
          const xPos = 32 - badgeSize / 2 - 2; // Posición X (la misma que antes)
          
          // Aumenta el valor aquí para mover el círculo más abajo.
          // Se ha ajustado de -2 a -0, lo que significa que el círculo está 2px más cerca del borde inferior.
          const yPos = 32 - badgeSize / 2 - 0; // Posición Y (más abajo)

          // Dibuja el círculo de fondo rojo
          ctx.beginPath();
          ctx.arc(xPos, yPos, badgeSize / 2, 0, Math.PI * 2, false);
          ctx.fillStyle = '#ff4d4f';
          ctx.fill();

          // 3. Dibuja el número en el centro del círculo
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 12px Arial';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(messageCount.toString(), xPos, yPos + 1);
      }

      // 4. Actualiza el favicon en el documento
      const link = document.querySelector("link[rel*='icon']");
      if (!link) {
          const newLink = document.createElement('link');
          newLink.rel = 'icon';
          document.head.appendChild(newLink);
          newLink.href = canvas.toDataURL('image/png');
      } else {
          link.href = canvas.toDataURL('image/png');
      }
    }*/
    
    const token = localStorage.getItem('token') || sessionStorage.getItem('token') || null;
    if(!token) {
      setMostrarPantallaCarga(false);
      return;
    }

    fetch('/api/usuarios/yo', { headers: { 'Authorization': `Bearer ${token}` } }).then(x => x.json()).then(x => {
      if(!x) {
        console.error('Error al obtener el usuario: ', x);
        setUsuario(null);
        setMostrarPantallaCarga(false);
        return;
      }
      setUsuario(x);
      setMostrarPantallaCarga(false);
    }).catch(err => {
      console.error('Error al obtener el usuario: ', err);
      setUsuario(null);
      setMostrarPantallaCarga(false);
    });

  }, []);

  if(mostrarPantallaCarga) {
    return (
      <PantallaCarga mostrar={mostrarPantallaCarga} />
    );
  }

  return <RouterProvider router={router} />;
}

export default Rutas;
