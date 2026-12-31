# Flivis — Movie Tracker

Aplicación web **FullStack** para organizar, descubrir y puntuar películas. Permite gestionar una biblioteca personal (pendientes, vistas y favoritas), escribir reseñas, visualizar estadísticas y administrar el catálogo mediante un panel con control de roles.

---

##  Funcionalidades principales

###  Autenticación y perfil
* Registro e inicio de sesión con **JWT** y contraseñas cifradas mediante **bcrypt**.
* Persistencia de sesión al recargar el navegador.
* Edición de perfil (nombre de usuario, biografía y cambio de avatar alojado en **Cloudinary**).
* Eliminación de cuenta propia.

### Catálogo, biblioteca y reseñas
* Exploración del catálogo con búsqueda, filtrado por género y orden.
* Gestión de lista personal con pestañas: Todas, pendientes, vistas y favoritas.
* Sistema de puntuación y reseñas por película.

###  Estadísticas personales
* Estadísticas en tiempo real: Películas vistas, pendientes, favoritas y tiempo visto.
* Gráfica circular de **Géneros más vistos**.
* Gráfica de barras de **Distribución de notas**.

###  Panel de administración
* Rutas protegidas por rol (`role: "admin"`).
* Operaciones CRUD sobre el catálogo de películas con subida de póster a **Cloudinary**.

---

## Stack tecnológico

| Entorno | Tecnologías |
| :--- | :--- |
| **Frontend** | React, Vite, CSS, JavaScript, Recharts |
| **Backend** | Node.js, Express |
| **Base de datos** | MongoDB, Mongoose |
| **Autenticación y seguridad** | JSON Web Tokens (JWT), bcrypt |
| **Imágenes** | Multer, Cloudinary |

---

## Estructura del proyecto

```text
flivis/
├── backend/       # API REST (Node.js, Express, MongoDB, Cloudinary)
├── frontend/      # Interfaz de usuario (React, Vite, Recharts)
└── README.md
```

---

## Requisitos previos

* Node.js
* Una base de datos **MongoDB**
* Una cuenta de Cloudinary para la subida de avatares y pósters

---

## Instalación y puesta en marcha en local

### 1. Clonar el repositorio

```bash
git clone
cd flivis
```

### 2. Configurar y arrancar el Backend

```bash
cd backend
npm install
```

Crea un archivo `.env` dentro de `backend/` con las variables de entorno:

```env
PORT=3000
MONGODB_URI
JWT_SECRET
CORS_ORIGIN
CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
```

Arranca el servidor:

```bash
npm run dev
```

### 3. Configurar y arrancar el Frontend

En una segunda terminal:

```bash
cd frontend
npm install
```

Crea un archivo `.env` dentro de `frontend/`:

```env
VITE_API_URL
```

Arranca la aplicación:

```bash
npm run dev
```

Abre la URL que indique Vite en la consola.

---

## Scripts disponibles (Frontend)

* `npm run dev` — Inicia el servidor de desarrollo con Vite.
* `npm run build` — Genera el build de producción en `dist/`.
* `npm run lint` — Ejecuta ESLint para comprobar la calidad del código.