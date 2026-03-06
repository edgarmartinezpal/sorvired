# SORVIRED — Guía Técnica Completa de la Aplicación

> Esta guía está pensada para dar contexto total a cualquier IA o desarrollador que no tenga familiaridad con el proyecto. Incluye arquitectura, pantallas, rutas, modelos de datos, lógica de negocio, roles y más.

---

## 1. ¿Qué es SorviRed?

SorviRed es una **red social completa** orientada a la accesibilidad. Permite a los usuarios publicar contenido multimedia (imágenes, vídeo, audio), interactuar con otros usuarios (likes, comentarios, seguir, mensajes privados), y gestionar un perfil propio. La plataforma dispone de un sistema de **roles jerarquizados** (usuario, mod, admin, creador), verificación de correo en el registro, soporte para múltiples idiomas y modos de daltonismo.

---

## 2. Arquitectura

### Stack Tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 16, React 19, TailwindCSS 3 |
| Backend | Node.js + Express (ESM) |
| Base de datos | MongoDB + Mongoose |
| Autenticación | JWT (30 días de expiración) |
| Emails | Nodemailer + Gmail SMTP |
| Tiempo real | Socket.IO |
| Transcripción de audio | @huggingface/transformers (Whisper local) |
| Imágenes | fluent-ffmpeg para conversión, multer para subida |

### Estructura de Carpetas

```
sorvired-nextjs/
├── backend/
│   ├── bd/modelos/         # Modelos Mongoose
│   ├── middleware/         # Auth, rate limiter, mod, roles, upload
│   ├── rutas/              # Rutas Express
│   ├── utils/              # email, archivos, transcripción, limpieza
│   ├── server.js           # Punto de entrada del servidor
│   └── .env                # Variables de entorno
└── frontend/
    ├── src/
    │   ├── app/            # Páginas (Next.js App Router)
    │   │   ├── components/ # Componentes globales (Navbar, Sidebar, etc.)
    │   │   ├── page.js     # Inicio
    │   │   ├── login/      # Página de login
    │   │   ├── registro/   # Página de registro
    │   │   ├── explorar/   # Explorar publicaciones
    │   │   ├── perfil/     # Perfil de usuario
    │   │   ├── publicar/   # Crear publicación
    │   │   ├── publicacion/# Detalle de publicación
    │   │   ├── mensajes/   # Sistema de mensajería
    │   │   ├── notificaciones/ # Notificaciones
    │   │   ├── dashboard/  # Dashboard del usuario
    │   │   └── admin/      # Panel de administración
    │   ├── componentes/    # Componentes reutilizables
    │   ├── contexts/       # LanguageContext
    │   ├── css/            # Estilos globales (globals.css, etc.)
    │   ├── hooks/          # Hooks personalizados
    │   └── locales/        # Traducciones (translations.json)
    ├── next.config.mjs     # Proxy API → localhost:3000
    └── tailwind.config.js  # Tema personalizado
```

### Proxy API

El frontend corre en el **puerto 3001** y proxea todas las llamadas `/api/*` al backend en el **puerto 3000** mediante `next.config.mjs`.

### Puertos

- **Frontend:** `http://localhost:3001`
- **Backend:** `http://localhost:3000`

---

## 3. Variables de Entorno

El archivo `.env` del **backend** debe contener:

```env
PORT=3000
MONGO_URI=mongodb://...
JWT_SECRET=tu_clave_secreta
EMAIL_USER=correo
EMAIL_PASS=contraseña_de_app_google
FRONTEND_URL=http://localhost:3001
```

---

## 4. Sistema de Roles

Los usuarios tienen uno o varios roles almacenados en el array `rols`. Roles disponibles:

| Rol | Permisos |
|---|---|
| `usuario` | Crear publicaciones, comentar, dar likes, seguir, mensajes, editar su propio perfil, eliminar su cuenta |
| `mod` | Todo lo de usuario + borrar/editar cualquier publicación y comentario, bloquear cuentas por moderación, editar perfil de otros usuarios, ver usuarios bloqueados |
| `admin` | Todo lo de mod + gestionar roles (dar/quitar `mod`), eliminar cuentas definitivamente, ver estadísticas del panel admin, ver conversaciones privadas de cualquier usuario |
| `creador` | Todo lo de admin + gestionar roles `admin` (dar/quitar). Rol único, protegido, no modificable |

### Jerarquía estricta

Un rol nunca puede actuar sobre un usuario de igual o mayor nivel jerárquico:
- `mod` no puede afectar a `admin`, `creador` ni a otro `mod`
- `admin` no puede afectar a `creador` ni a otro `admin`
- `creador` puede actuar sobre todos

### `bloqueadoMod`

Campo booleano en el usuario. Cuando es `true`:
- El usuario puede seguir accediendo a la plataforma pero **no puede publicar, comentar, dar likes, ni enviar mensajes**
- Sus publicaciones son **invisibles** en el feed y búsqueda para otros usuarios no-mod
- Su perfil muestra advertencia de bloqueo

---

## 5. Base de Datos — Modelos

### Usuario

```
nombre: String (único, requerido)
correo: String (único, requerido)
contrasena: String (hasheada con bcrypt)
avatar: String (URL, default: /avatar-edtrick.png)
bio: String (máx. 300 caracteres)
seguidores: [ObjectId → Usuario]
seguidos: [ObjectId → Usuario]
rols: ['creador'|'admin'|'mod'|'usuario'] (default: ['usuario'])
bloqueados: [ObjectId → Usuario]
bloqueadoMod: Boolean (default: false)
verificado: Boolean (default: false)
verificacionToken: String
timestamps: true (createdAt, updatedAt)
```

### Publicación

```
autor: ObjectId → Usuario (requerido)
texto: String (requerido, máx. 2000 chars)
archivos: [{ url, tipo: 'imagen'|'video'|'audio', nombre }]
transcripcion: String (generada automáticamente para audios)
likes: [ObjectId → Usuario]
guardados: [ObjectId → Usuario]
timestamps: true
```

### Comentario

```
autor: ObjectId → Usuario (requerido)
publicacion: ObjectId → Publicacion (requerido)
texto: String (máx. 500 chars)
archivos: [{ url, tipo, nombre }]
padre: ObjectId → Comentario (null = comentario raíz, si hay valor = respuesta)
timestamps: true
```

### Notificación

```
tipo: 'like'|'comentario'|'seguimiento'|'compartir'|'transcripcion'
emisor: ObjectId → Usuario
receptor: ObjectId → Usuario
referencia: ObjectId (ID de la publicación o recurso relacionado)
leida: Boolean (default: false)
timestamps: true
```

### Conversación

```
participantes: [ObjectId → Usuario]
esGrupo: Boolean (default: false)
nombreGrupo: String
creador: ObjectId → Usuario
ultimaActividad: Date
timestamps: true
```

### Mensaje

```
conversacion: ObjectId → Conversacion (requerido)
remitente: ObjectId → Usuario (requerido)
texto: String (máx. 2000 chars)
leidoPor: [ObjectId → Usuario]
editado: Boolean (default: false)
publicacionCompartida: ObjectId → Publicacion (null = sin publicación compartida)
archivos: [{ url, tipo, nombre }]
respuestaA: ObjectId → Mensaje (null = mensaje nuevo, valor = respuesta a otro)
timestamps: true
```

---

## 6. API REST — Endpoints del Backend

### Auth — `/api/usuarios`

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/registrar` | No | Registra usuario (envía email de verificación) |
| GET | `/verificar/:token` | No | Verifica la cuenta por token de email |
| POST | `/login` | No | Inicia sesión (devuelve JWT) |
| GET | `/yo` | Sí | Devuelve el usuario autenticado actual |

### Publicaciones — `/api/publicaciones`

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/feed` | Opcional | Feed de publicaciones (paginado, ?pagina=1&limite=10) |
| GET | `/explorar` | Opcional | Publicaciones globales para explorar |
| POST | `/` | Sí | Crear publicación (texto + hasta 2 imágenes, ó 1 vídeo, ó 1 audio) |
| GET | `/:id` | Opcional | Detalle de una publicación |
| DELETE | `/:id` | Sí (autor) | Eliminar propia publicación |
| PUT | `/:id/texto` | Sí (autor) | Editar texto de propia publicación |
| POST | `/:id/like` | Sí | Dar like / quitar like (toggle) |
| POST | `/:id/guardar` | Sí | Guardar / desguardar publicación (toggle) |
| GET | `/guardadas` | Sí | Publicaciones guardadas por el usuario |
| POST | `/:id/comentar` | Sí | Crear comentario en publicación |
| GET | `/:id/comentarios` | Opcional | Obtener comentarios paginados |
| DELETE | `/comentarios/:id` | Sí (autor) | Eliminar propio comentario |
| POST | `/:id/compartir` | Sí | Compartir publicación por mensaje privado |

### Perfil — `/api/perfil`

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/:id` | Opcional | Perfil público de un usuario |
| GET | `/:id/publicaciones` | Opcional | Publicaciones de un usuario (paginadas) |
| PUT | `/editar` | Sí | Editar propio perfil (nombre, bio, avatar) |
| PUT | `/cambiar-contrasena` | Sí | Cambiar contraseña (exige la actual) |
| DELETE | `/eliminar-cuenta` | Sí | Eliminar cuenta propia definitivamente |

### Seguimiento — `/api/seguimiento`

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/:userId/seguir` | Sí | Seguir a un usuario |
| DELETE | `/:userId/seguir` | Sí | Dejar de seguir |
| GET | `/mutuos` | Sí | Listar usuarios que se siguen mutuamente (para compartir) |

### Bloqueo — `/api/bloqueo`

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/:id` | Sí | Bloquear un usuario |
| DELETE | `/:id` | Sí | Desbloquear un usuario |
| GET | `/` | Sí | Lista de usuarios bloqueados |
| GET | `/:id/estado` | Sí | Comprobar si un usuario está bloqueado |

### Notificaciones — `/api/notificaciones`

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/` | Sí | Listar notificaciones del usuario (paginadas) |
| GET | `/no-leidas` | Sí | Contar notificaciones no leídas (para badge) |
| PUT | `/leer-todas` | Sí | Marcar todas como leídas |
| PUT | `/:id/leer` | Sí | Marcar una notificación como leída |

### Mensajes — `/api/mensajes`

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/no-leidos` | Sí | Número total de mensajes no leídos (badge) |
| GET | `/conversaciones` | Sí | Listar conversaciones del usuario |
| POST | `/conversaciones` | Sí | Crear nueva conversación (1:1 o grupo) |
| GET | `/conversaciones/:id` | Sí | Detalle de conversación + mensajes |
| GET | `/conversaciones/:id/mensajes` | Sí | Mensajes paginados de una conversación |
| POST | `/conversaciones/:id/mensajes` | Sí | Enviar mensaje (con soporte de archivos) |
| PATCH | `/conversaciones/:convId/mensajes/:id` | Sí | Editar mensaje propio |
| DELETE | `/conversaciones/:convId/mensajes/:id` | Sí | Eliminar mensaje propio |
| PATCH | `/conversaciones/:id/leer` | Sí | Marcar mensajes como leídos |

### Búsqueda — `/api/busqueda`

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/?q=texto` | Opcional | Buscar usuarios y publicaciones por texto |

### Moderación — `/api/mod`

> Requiere rol `mod`, `admin` o `creador`

| Método | Ruta | Descripción |
|---|---|---|
| DELETE | `/publicaciones/:id` | Eliminar cualquier publicación |
| PUT | `/publicaciones/:id/texto` | Editar texto de cualquier publicación |
| PUT | `/publicaciones/:id/transcripcion` | Editar transcripción de cualquier publicación |
| DELETE | `/comentarios/:id` | Eliminar cualquier comentario |
| PUT | `/usuarios/:id/perfil` | Editar perfil de cualquier usuario |
| DELETE | `/usuarios/:id` | Eliminar cuenta definitivamente |
| POST | `/usuarios/:id/bloquear` | Bloquear cuenta (bloqueadoMod=true) |
| DELETE | `/usuarios/:id/bloquear` | Desbloquear cuenta |

### Administración — `/api/admin`

> Requiere rol `admin` o `creador`

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/usuarios` | Listar usuarios con filtros, orden y paginación |
| GET | `/estadisticas` | Estadísticas globales (usuarios, publicaciones, interacciones, mensajería) |
| PUT | `/usuarios/:id/rol` | Dar/quitar rol `mod` |
| PUT | `/usuarios/:id/rol-admin` | Dar/quitar rol `admin` (solo `creador`) |
| DELETE | `/usuarios/:id` | Eliminar cuenta definitivamente |
| GET | `/usuarios/:id/conversaciones` | Ver conversaciones de cualquier usuario |
| GET | `/usuarios/:id/conversaciones/:convId/mensajes` | Ver mensajes de cualquier conversación |

---

## 7. Pantallas del Frontend

### 7.1 Inicio — `/`

**Ruta:** `src/app/page.js`

**Descripción:** Feed principal de publicaciones. Carga con paginación infinita (infinite scroll).

**Comportamiento:**
- Si el usuario **no está autenticado**: muestra una tarjeta de bienvenida con logo, título, subtítulo y dos botones: "Iniciar sesión" y "Crear cuenta"
- Si el usuario **está autenticado**: muestra un saludo con su nombre en la cabecera del feed
- El feed carga las publicaciones paginadas con lazy loading automático
- Muestra skeleton loading mientras carga
- Muestra "📭 Sin publicaciones" si el feed está vacío
- Muestra "Has llegado al final" cuando se acaban las páginas

**Botones:**
- `Iniciar sesión` → `/login`
- `Crear cuenta` → `/registro`
- `Reintentar` (en caso de error de carga)

---

### 7.2 Login — `/login`

**Ruta:** `src/app/login/page.js`
**Componente principal:** `src/componentes/autenticacion/LoginModal.jsx`

**Descripción:** Pantalla de inicio de sesión.

**Campos:**
- `Correo electrónico` (input type email)
- `Contraseña` (input type password, con botón de mostrar/ocultar)

**Botones:**
- `Iniciar sesión` → POST /api/usuarios/login
- Enlace `¿No tienes cuenta? Regístrate` → `/registro`

**Comportamiento:**
- Si las credenciales son correctas y la cuenta está verificada → guarda JWT en localStorage y redirige a `/`
- Si la cuenta no está verificada → muestra error "Verifica tu correo antes de entrar" (HTTP 403)
- Si las credenciales son incorrectas → muestra "Credenciales inválidas" (HTTP 401)
- Rate limiting activo (limitadorAuth)

---

### 7.3 Registro — `/registro`

**Ruta:** `src/app/registro/page.js`
**Componente principal:** `src/componentes/autenticacion/RegistroModal.jsx`

**Descripción:** Pantalla de creación de cuenta.

**Campos:**
- `Nombre de usuario` (único)
- `Correo electrónico` (único)
- `Contraseña` (mínimo 8 chars, 1 mayúscula, 1 número, 1 carácter especial)

**Botones:**
- `Crear cuenta` → POST /api/usuarios/registrar
- Enlace `¿Ya tienes cuenta? Inicia sesión` → `/login`

**Comportamiento post-registro:**
- Se genera un token único y se envía un email con un enlace de verificación
- El formulario se reemplaza por un mensaje de éxito con icono de email: "Revisa tu correo para verificar tu cuenta"
- El usuario NO queda logueado hasta hacer clic en el enlace del email
- Un botón `Ir al inicio de sesión` redirige a `/login`

**Verificación de email:**
- El enlace en el email apunta a: `GET /api/usuarios/verificar/:token`
- Activa la cuenta (`verificado: true`), genera un JWT y muestra una página HTML que redirige a `/login`

---

### 7.4 Inicio — Feed con Navbar

**Componente:** `src/app/components/NavbarWrapper.js`

**Descripción:** Barra de navegación superior fija. Presente en todas las pantallas.

**Elementos:**
- **Logo** "SorviRed" → enlace a `/`
- **Inicio** (icono de casa) → `/`
- **Explorar** (icono de lupa) → `/explorar`
- **Mensajes** (icono de chat) + badge con mensajes no leídos → `/mensajes`
- **Búsqueda** (barra de texto con debounce de 400ms) → muestra dropdown de resultados en tiempo real (usuarios y publicaciones)
- **Botón Crear** (signo +, verde) → `/publicar` (solo si usuario autenticado y no bloqueadoMod)
- **Campana de notificaciones** + badge numérico → abre `NotificacionesDropdown`
- **Avatar del usuario** (menú desplegable = `PerfilWrapper`)
- **Menú hamburguesa** (solo móvil) → abre panel lateral con todos los enlaces

**Badge de mensajes/notificaciones:** Se actualiza cada 30 segundos automáticamente con polling.

---

### 7.5 Explorar — `/explorar`

**Ruta:** `src/app/explorar/page.js`

**Descripción:** Feed global de publicaciones, sin filtro de seguidos. Muestra publicaciones ordenadas por fecha descendente.

**Comportamiento:**
- Carga 10 publicaciones por página con infinite scroll
- Accesible sin autenticación

---

### 7.6 Perfil de Usuario — `/perfil/[id]`

**Ruta:** `src/app/perfil/[id]/page.js` (con parámetro dinámico)

**Descripción:** Página pública del perfil de cualquier usuario.

**Secciones:**
- **Cabecera de perfil:** Avatar, nombre, bio, contador de seguidores y seguidos, fecha de registro, botones de acción
- **Lista de publicaciones** del usuario (paginadas con infinite scroll)

**Botones (según contexto):**

*Para usuarios no autenticados:*
- `Iniciar sesión para seguir`

*Para usuarios autenticados viendo perfil ajeno:*
- `Seguir` / `Dejar de seguir`
- `Bloquear` / `Desbloquear`
- `Enviar mensaje` → abre o crea conversación privada y redirige a `/mensajes`

*Para el propio usuario:*
- `Editar perfil` → abre modal de edición de perfil

*Para moderadores/admins viendo perfil ajeno:*
- Panel de moderación con botones: `Bloquear cuenta`, `Desbloquear cuenta`, `Eliminar cuenta`, `Editar perfil por moderación`

---

### 7.7 Publicar — `/publicar`

**Ruta:** `src/app/publicar/page.js`

**Descripción:** Formulario para crear una nueva publicación.

**Campos:**
- **Área de texto** (máx. 2000 caracteres) — requerido
- **Selector de multimedia** (`MultimediaSelector`):
  - Hasta 2 imágenes (jpg, png, gif, webp)
  - 1 vídeo (mp4, webm)
  - 1 audio (mp3, wav, ogg)
  - Nota: imágenes no se pueden mezclar con vídeo/audio

**Botones:**
- `Publicar` → POST /api/publicaciones (deshabilita si: enviando, transcribiendo, texto vacío, bloqueadoMod)
- `Eliminar archivo` (icono ×) para cada archivo adjunto
- `Cancelar` → vuelve atrás

**Comportamiento:**
- Solo accesible para usuarios autenticados y no bloqueadoMod
- Si se adjunta un audio, se lanza transcripción automática en segundo plano (Whisper local) y se notifica al usuario cuando termina

---

### 7.8 Detalle de Publicación — `/publicacion/[id]`

**Ruta:** `src/app/publicacion/[id]/page.js`

**Descripción:** Vista completa de una publicación con sus comentarios.

**Secciones:**
- **Tarjeta de publicación** completa (autor, texto, multimedia, acciones)
- **Sección de comentarios** con paginación

**Funcionalidades de la tarjeta de publicación** (`TarjetaPublicacion.js`):
- Muestra avatar + nombre del autor (enlace a su perfil)
- Texto del post
- Archivos multimedia adjuntos (imagen, vídeo, audio con controles)
- Transcripción del audio (expandible, si existe)
- Botón **Me gusta** ❤ (toggle, muestra contador)
- Botón **Comentar** 💬 (muestra/oculta el campo de comentario)
- Botón **Compartir** (abre lista de contactos mutuos para compartir por mensaje)
- Botón **Guardar** 🔖 (toggle, guarda/desguarda)
- Tiempo relativo del post (ej. "hace 3 horas")
- Menú de opciones (`...`) si el usuario es autor o moderador:
  - `Editar texto`
  - `Eliminar publicación`
  - (Para mods) `Editar transcripción`

**Comentarios:**
- Se muestran 2 comentarios preview en las tarjetas del feed
- En el detalle se muestran todos con paginación
- Cada comentario puede tener **respuestas anidadas** (un nivel)
- Campos: texto (máx. 500 chars) y/o archivo multimedia
- Botones: `Comentar`, `Responder`, `Eliminar` (propio o mod)

---

### 7.9 Mensajes — `/mensajes`

**Ruta:** `src/app/mensajes/page.js`

**Descripción:** Sistema de mensajería privada en tiempo real.

**Diseño:** Dos paneles:
- **Panel izquierdo:** Lista de conversaciones con la última actividad, avatar de participantes, último mensaje, y badge de no leídos
- **Panel derecho:** Ventana de chat en tiempo real (Socket.IO)

**Funcionalidades:**
- Crear nueva conversación (1:1 o grupo)
- Enviar mensajes de texto
- Adjuntar hasta 4 archivos por mensaje (imagen, vídeo, audio)
- **Responder a un mensaje** (quote reply)
- **Editar mensajes** propios
- **Eliminar mensajes** propios
- **Compartir publicaciones** dentro de un mensaje
- Indicador de mensajes leídos
- Scroll automático al último mensaje
- Uso de Socket.IO para recepción de mensajes en tiempo real

**Restricción:** Usuarios `bloqueadoMod` no pueden enviar ni recibir mensajes.

---

### 7.10 Notificaciones — `/notificaciones`

**Ruta:** `src/app/notificaciones/page.js`

**Descripción:** Panel de notificaciones del usuario.

**Tipos de notificación mostradas:**
- Alguien dio like a tu publicación
- Alguien comentó tu publicación
- Alguien empezó a seguirte
- Alguien compartió tu publicación
- Transcripción automática completada

**Interacciones:**
- `Marcar todo como leído`
- Al hacer clic en una notificación → navega a la publicación o perfil relacionado

**Dropdown rápido** (en el Navbar): muestra las últimas notificaciones sin abandonar la página. Botón "Ver todas" lleva a `/notificaciones`.

---

### 7.11 Dashboard — `/dashboard`

**Ruta:** `src/app/dashboard/page.js`

**Descripción:** Panel personal del usuario autenticado.

**Secciones:**
- Estadísticas personales (publicaciones, seguidores, seguidos)
- Accesos rápidos a configuraciones
- Listado de publicaciones guardadas

**Subpáginas:**
- `/dashboard/config` — Configuración de la cuenta

---

### 7.12 Configuración — `/dashboard/config`

**Ruta:** `src/app/dashboard/config/page.js`

**Descripción:** Pantalla de ajustes de la cuenta del usuario.

**Secciones:**

**Editar perfil:**
- Cambiar avatar (con recorte de imagen, `CropPopup`)
- Editar nombre de usuario
- Editar bio (máx. 300 chars)
- Botón `Guardar cambios`

**Cambiar contraseña:**
- Contraseña actual
- Nueva contraseña (con validación de complejidad)
- Botón `Cambiar contraseña`

**Accesibilidad:**
- Cambiar idioma de la UI (ES, EN, ZH, JA, RU)
- Cambiar modo de daltonismo (Normal, Protanopia, Deuteranopia, Tritanopia)
- Modo oscuro / claro

**Zona de peligro:**
- `Eliminar cuenta` → elimina cuenta y todos sus datos definitivamente

---

### 7.13 Panel de Administración — `/admin`

**Ruta:** `src/app/admin/page.js`

**Acceso:** Solo usuarios con rol `admin` o `creador`

**Descripción:** Panel de control de la plataforma.

**Secciones:**

**Estadísticas globales:**
- Total de usuarios (+ altas hoy, esta semana)
- Total de publicaciones (+ hoy)
- Total de comentarios
- Total de likes y guardados
- Total de conversaciones y mensajes

**Gestión de usuarios:**
- Tabla con filtros (por rol, bloqueadoMod, búsqueda por nombre/correo)
- Ordenar por fecha de registro, nombre, etc.
- Acciones por usuario:
  - Ver perfil
  - Dar/quitar rol `mod` (admin y creador)
  - Dar/quitar rol `admin` (solo creador)
  - Bloquear/desbloquear por moderación (bloqueadoMod)
  - Eliminar cuenta definitivamente
  - Ver conversaciones privadas del usuario

---

## 8. Componentes Clave

### TarjetaPublicacion (`TarjetaPublicacion.js`)
El componente más complejo de la aplicación. Renderiza un post con todos sus elementos interactivos: multimedia, acciones, comentarios inline, menú de moderación, compartir, etc.

### NavbarWrapper (`NavbarWrapper.js`)
Navegación global. Incluye búsqueda con debounce, badge de notificaciones y mensajes, menú de perfil y menú hamburguesa para móvil.

### PerfilWrapper (`PerfilWrapper.js`)
Menú desplegable del avatar de usuario en la Navbar. Permite acceder al perfil, dashboard, configuración y cerrar sesión.

### SidebarWrapper (`SidebarWrapper.js`)
Barra lateral con sugerencias de usuarios a seguir y navegación secundaria.

### NotificacionesDropdown (`NotificacionesDropdown.js`)
Dropdown de notificaciones en tiempo real. Permite marcar como leídas sin salir de la página.

### Avatar (`Avatar.js`)
Componente de imagen de avatar con fallback a imagen por defecto.

### UserProvider (`UserProvider.js`)
Context global que gestiona el estado del usuario autenticado. Carga el usuario al arrancar desde el token en localStorage/sessionStorage.

### MultimediaSelector (`MultimediaSelector.js`)
Selector de archivos multimedia con previsualización.

### CropPopup (`CropPopup.js`)
Modal de recorte de imagen (para avatares), usando `react-easy-crop`.

---

## 9. Sistema Multimedia

### Publicaciones
- Subida con `multer` al directorio `frontend/public/publicaciones/`
- Soporta: imágenes (jpg, png, gif, webp), vídeo (mp4, webm), audio (mp3, wav, ogg)
- Límites: máx. 2 imágenes, ó 1 vídeo, ó 1 audio. No mezclar.

### Mensajes
- Hasta 4 archivos por mensaje
- Almacenados en `frontend/public/mensajes/`

### Avatares
- Subida y almacenamiento en `frontend/public/fotos_de_perfil/`
- Recorte previo mediante CropPopup
- Avatar anterior se borra al cambiar de foto

---

## 10. Transcripción Automática de Audio

Cuando el usuario publica un audio, el backend lanza en segundo plano:

1. `procesarTranscripcionSegundoPlano()` (`transcripcionUtils.js`)
2. Usa `@huggingface/transformers` con el modelo **Whisper** (openai/whisper-small) para transcribir el audio a texto
3. Convierte el audio a WAV (16kHz) usando `fluent-ffmpeg` (requiere ffmpeg instalado en el sistema)
4. Guarda la transcripción en el campo `transcripcion` de la publicación
5. Envía una notificación al autor del post con `tipo: 'transcripcion'`

---

## 11. Accesibilidad

La aplicación tiene diseño orientado a accesibilidad:

- **Clases CSS base:**
  - `.btn-accesible` → botones con mínimo 56×56px, fuente 1.1rem, peso 700
  - `.input-accesible` → campos con mínimo 56px alto, borde 2px, fuente 1.05rem
- **Focus ring** visible (4px, azul brillante)
- **Fuente base** del body: 17px, line-height 1.6
- **Textos escalables** con clases Tailwind `accesible-sm` (16px) hasta `accesible-2xl` (30px)
- **Modos de daltonismo**: Protanopia, Deuteranopia, Tritanopia (cambian paleta de colores)
- **Modo oscuro** (clase `.dark` en `<html>`)
- **aria-label** en todos los botones e iconos interactivos
- **`role`** semántico en componentes principales

---

## 12. Sistema de Idiomas

Fichero de traducciones: `src/locales/translations.json`

**Idiomas soportados:** Español (ES), Inglés (EN), Chino (ZH), Japonés (JA), Ruso (RU)

**Uso en componentes:**
```js
import { useLanguage } from '../../contexts/LanguageContext'
const { t } = useLanguage()
// Uso: t('claveDeTrad') o t('clave', { variable })
```

El idioma se guarda en el estado/configuración del usuario y persiste entre sesiones.

---

## 13. Seguridad

- **Contraseñas:** hasheadas con bcrypt (salt 10 rondas)
- **JWT:** firm con `JWT_SECRET`, expiración 30 días
- **Verificación de email:** obligatoria antes del primer login
- **Rate limiting:** limitadores separados para auth, publicaciones, acciones, ajustes y global
- **Roles y jerarquía:** verificados en cada endpoint de mod y admin
- **`bloqueadoMod`:** restringe acciones en tiempo real en el frontend y el backend
- **Bloqueo de usuarios:** el usuario puede bloquear a otros, lo que también elimina el seguimiento mutuo

---

## 14. Socket.IO — Eventos en Tiempo Real

El servidor Socket.IO corre junto al servidor HTTP (mismo puerto):

**Eventos emitidos por el servidor:**
- `nuevoMensaje` — nuevo mensaje en una conversación
- `mensajeEditado` — mensaje editado
- `mensajeEliminado` — mensaje eliminado

**Eventos recibidos del cliente:**
- `joinConversation(id)` — unirse a la sala de una conversación
- `leaveConversation(id)` — salir de la sala

**Autenticación de Socket:** El middleware del socket verifica el JWT igual que el middleware HTTP.

---

## 15. Comandos de Desarrollo

```bash
# Backend
cd backend
npm install
node server.js       # o nodemon server.js

# Frontend
cd frontend
npm install
npm run dev          # Corre en http://localhost:3001
```

---

## 16. Archivos de Configuración Clave

| Archivo | Descripción |
|---|---|
| `backend/.env` | Variables de entorno del servidor |
| `frontend/next.config.mjs` | Proxy API y configuración Next.js |
| `frontend/tailwind.config.js` | Tema, colores, fuentes y animaciones |
| `frontend/src/css/globals.css` | Variables CSS, estilos de botones, inputs y accesibilidad |
| `frontend/src/locales/translations.json` | Todas las cadenas de texto de la UI en 5 idiomas |

---