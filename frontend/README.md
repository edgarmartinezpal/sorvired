# SorviRed - Frontend con Next.js

Este proyecto ha sido migrado de Vite + React a Next.js.

## Inicio Rápido

### Instalación
```bash
npm install
```

### Desarrollo
```bash
npm run dev
```

Abre [http://localhost:3001](http://localhost:3001) en tu navegador.

### Producción
```bash
npm run build
npm run start
```

## Estructura del Proyecto

```
frontend/
├── public/                # Archivos estáticos
│   ├── avatar-edtrick.png
│   └── sorvired-logo.png
├── src/
│   ├── app/              # Directorio de Next.js App Router
│   │   ├── components/   # Componentes wrappers para Next.js
│   │   ├── dashboard/    # Páginas del dashboard
│   │   ├── layout.js     # Layout principal
│   │   └── page.js       # Página de inicio
│   ├── componentes/      # Componentes React originales
│   ├── css/              # Estilos CSS
│   ├── rutas/            # Sistema de rutas antiguo (no usado)
│   └── main.jsx          # Entry point antiguo (no usado)
├── next.config.mjs       # Configuración de Next.js
└── package.json          # Dependencias

```

## Características

- **Next.js 16** con App Router
- **React 19**
- **Material-UI** para componentes
- **React Loading Indicators** para pantallas de carga
- **Autenticación** con tokens JWT
- **Dashboard** con navegación lateral
- **Proxy API** configurado para el backend

## API

El proxy de API está configurado para redirigir las peticiones `/api/*` al backend en `http://localhost:3000`.

## Desarrollo con Electron

Para ejecutar la aplicación con Electron:
```bash
npm run devElectron
```

Nota: El script ha sido actualizado para usar Next.js en el puerto 3000.

## Migración desde Vite

Consulta el archivo `MIGRACION_NEXTJS.md` para detalles sobre la migración.

## Licencia

Propietario - SorviRed