# Flivis — Movie Tracker

Aplicación web FullStack para organizar, descubrir y puntuar películas. Permite gestionar una biblioteca personal (pendientes, vistas y favoritas), escribir reseñas, visualizar estadísticas y administrar el catálogo mediante un panel con control de roles.

## Despliegue

* **Frontend (Netlify):** [https://flivis.netlify.app](https://flivis.netlify.app)
* **Backend API (Render):** [https://flivis-api.onrender.com](https://flivis-api.onrender.com)

## Enfoque y propósito

Flivis nace para resolver un problema cotidiano del público cinéfilo: llevar un diario personal de películas vistas, pendientes y valoradas sin depender de notas sueltas ni hojas de cálculo.

El diseño prioriza una experiencia limpia y cómoda:

* **Estética de cine en modo oscuro.**
* **Acciones rápidas sin fricción:** marcado de estado (Pendiente / Vista) desde las propias tarjetas y navegación por pestañas con contadores en vivo.
* **Feedback claro y accesibilidad:** notificaciones inmediatas, estados de carga y error con opción de reintento.

## Funcionalidades principales

### Autenticación y perfil

* Registro e inicio de sesión con JWT y contraseñas cifradas mediante bcrypt.
* Persistencia de sesión al recargar el navegador y redirección segura a la ruta previa tras iniciar sesión.
* Edición de perfil mediante `FormData`: nombre de usuario, biografía (máx. 250 caracteres) y cambio de avatar alojado en Cloudinary (máx. 5 MB).
* Eliminación de cuenta propia de manera sencilla.

### Catálogo, biblioteca y reseñas

* **Portada (`/`):** selección de las 8 películas mejor valoradas del catálogo.
* **Exploración (`/explore`):** búsqueda en tiempo real por título o director, filtrado por género y ordenación (más recientes en Flivis, mejor valoradas, año de estreno y alfabético).
* **Ficha de película (`/movies/:id`):** metadatos, sinopsis, nota de TMDB (cuando está disponible), media y recuento de valoraciones en Flivis, panel de seguimiento personal y reseñas de la comunidad.
* **Mi Biblioteca (`/watchlist`):** gestión de lista personal por pestañas (Todas, Pendientes, Vistas y Favoritas) con contadores actualizados.

### Estadísticas personales

* Métricas en tiempo real desde el perfil: películas vistas, pendientes, favoritas y tiempo visto.
* Gráfica circular de Géneros más vistos(**Recharts**).
* Gráfica de barras de Distribución de notas (**Recharts**).

### Panel de administración

* Acceso restringido por rol (`role: "admin"`) mediante rutas protegidas en frontend y middlewares en backend.
* Operaciones CRUD sobre el catálogo global de películas con subida de póster a Cloudinary, filtrado local por título o director, desplazamiento suave al formulario de edición y confirmación de borrado.

## Stack tecnológico

| Entorno | Tecnologías |
| :--- | :--- |
| **Frontend** | React, Vite, React Router, Vanilla CSS, JavaScript |
| **Librerías UI / estado de formularios** | Recharts, React Hook Form, Sonner |
| **Backend** | Node.js, Express |
| **Base de datos** | MongoDB, Mongoose |
| **Autenticación y seguridad** | JSON Web Tokens (JWT), bcrypt |
| **Subida de archivos** | Multer, Cloudinary (`FormData`) |
| **Despliegue** | Netlify + Render |

## Modelo de datos y semilla

La base de datos se organiza en tres colecciones relacionadas en MongoDB:

* **`users` (`backend/src/api/models/user.js`):** cuentas de usuario (`username`, `email`, `password`, `avatar`, `role` y `bio`).
* **`movies` (`backend/src/api/models/movie.js`):** catálogo global de películas (`title`, `director`, `releaseYear`, `duration`, `genres`, `synopsis`, `poster`, `tmdbRating`, `averageRating` y `ratingsCount`).
* **`userMovies` (`backend/src/api/models/userMovie.js`):** colección intermedia que relaciona usuarios y películas, almacenando el estado (`watchlist` / `watched`), marca de favorita (`isFavorite`), puntuación (`rating`) y reseña (`review`).

### Carga inicial desde CSV

Los datos iniciales provienen de archivos CSV exportados desde Excel (`users.csv`, `movies.csv` y `userMovies.csv`) y se insertan mediante `backend/src/utils/seeds/movie.seed.js`, que utiliza el módulo **`fs`** de Node.js para su lectura.

## Decisiones técnicas

### Arquitectura y hooks en React

El frontend está separado por responsabilidades (`pages`, `components`, `context`, `hooks`, `services`, `styles`) y emplea hooks específicos para necesidades concretas:

* **`useReducer` (`useMovies`):** centraliza las transiciones de estado del catálogo (carga, éxito, error, filtros y lista de géneros disponibles).
* **`useEffect` con `AbortController`:** cancela peticiones en vuelo al desmontar componentes o cambiar filtros/rutas, combinado con un debounce de 250 ms en el buscador.
* **`useMemo`:** calcula géneros ordenados, contadores y pestañas en la biblioteca, el filtro del panel de administración y un mapa indexado (`movieMap`) para consultar entradas por película en tiempo constante.
* **`useCallback` y `React.memo`:** estabiliza manejadores y evita renderizados innecesarios en filas y tarjetas (`AdminRow`, `ReviewCard`).
* **`useRef`:** gestiona el scroll suave al editar películas, evita envíos de borrado duplicados y limpia el `<input type="file">` tras actualizar el avatar.
* **`useWatch` (`react-hook-form`):** muestra en vivo el contador de caracteres de la biografía.
* **Custom hooks propios:** `useAuth`, `useMovies` y `useUserMovies`.

### Sistema de diseño en Vanilla CSS 

* **`frontend/src/styles/style.css`:** centraliza el sistema de diseño en `:root` (`color-scheme: dark`, colores, espaciados, bordes, radios, dimensiones de layout, capas, transiciones y tipografía fluida con `clamp()`), junto con clases reutilizables.
* **Estilos modulares:** cada página y componente cuenta con su propia hoja CSS.