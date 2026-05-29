Genera un proyecto FULL STACK completo de e-commerce moderno y profesional utilizando React + Vite para el frontend y Node.js + Express para el backend.

La aplicación debe tener una apariencia premium, moderna, fluida e interactiva, inspirada visualmente en tiendas como Apple, Nike, Adidas o Shopify.

El proyecto debe seguir buenas prácticas de arquitectura de software, separación de responsabilidades, código limpio y estructura escalable.

# STACK OBLIGATORIO

## Frontend
- React
- Vite
- Tailwind CSS
- Framer Motion
- React Router DOM
- Axios
- React Icons
- Context API o Zustand para manejo de estado
- React Hot Toast para notificaciones

## Backend
- Node.js
- Express.js
- Prisma ORM
- PostgreSQL
- JWT Authentication
- bcrypt
- dotenv
- cors
- helmet
- morgan

## Base de Datos
- PostgreSQL

## Deploy y Contenedores
- Docker
- Docker Compose
- Compatible con Coolify
- Variables de entorno configuradas correctamente

# OBJETIVO

Crear una tienda online moderna con:
- diseño responsive
- animaciones suaves
- arquitectura modular
- autenticación segura
- carrito dinámico
- manejo de órdenes
- panel básico de usuario
- integración API REST

# FRONTEND - FUNCIONALIDADES

## UI / UX
- Diseño moderno tipo premium
- Dark mode funcional
- Responsive design completo
- Animaciones suaves con Framer Motion
- Skeleton loaders
- Loader global
- Toast notifications
- Efectos hover modernos
- Transiciones entre páginas
- Navbar sticky responsive
- Footer moderno

## Páginas
- Home moderna con hero/banner animado
- Shop / Catálogo de productos
- Detalle de producto
- Carrito de compras
- Checkout
- Login
- Registro
- Perfil de usuario
- Página 404 personalizada

## Funcionalidades
- Buscador de productos
- Filtros por categoría
- Ordenamiento de productos
- Agregar/quitar carrito
- Persistencia del carrito
- Sistema de autenticación JWT
- Protección de rutas privadas
- Manejo global de estado
- Consumo API con Axios

# BACKEND - FUNCIONALIDADES

## API REST
Crear una API REST modular y escalable con:

### Auth
- Registro
- Login
- JWT
- Hash de contraseñas con bcrypt
- Middleware de autenticación

### Productos
- CRUD completo
- Paginación
- Búsqueda
- Filtros

### Categorías
- CRUD completo

### Usuarios
- CRUD completo
- Perfil usuario autenticado

### Órdenes
- Crear órdenes
- Obtener órdenes
- Historial de compras

# ARQUITECTURA BACKEND

Usar arquitectura modular separando:

- routes
- controllers
- services
- middleware
- validators
- utils
- config

Cada responsabilidad debe estar en su propio archivo.

Ejemplo:
- login con email/password → archivo independiente
- login Google → archivo independiente
- generación JWT → util separado
- validaciones → archivos separados

NO colocar toda la lógica en un solo archivo.

# BASE DE DATOS

Usar Prisma ORM con:
- relaciones correctamente definidas
- modelos escalables
- timestamps automáticos
- Prisma Client configurado

Modelos mínimos:
- User
- Product
- Category
- Order
- OrderItem

# CONFIGURACIÓN AUTOMÁTICA

Al iniciar el backend ejecutar automáticamente:

```bash
npx prisma db push



Estructura profesional de carpetas:



mi-tienda/
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── routes/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── services/
│   │   ├── store/
│   │   ├── utils/
│   │   ├── styles/
│   │   ├── animations/
│   │   └── constants/
│   │
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── prisma/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── validators/
│   │   ├── utils/
│   │   ├── database/
│   │   └── modules/
│   │
│   ├── package.json
│   └── Dockerfile
│
├── docker-compose.yml
├── README.md
└── .gitignore



Agregar:

\- Variables de entorno


\- Arquitectura modular



DOCKER

Crear:

Dockerfile frontend
Dockerfile backend
docker-compose funcional
conexión automática PostgreSQL
persistencia de datos
compatibilidad Coolify
CALIDAD DEL CÓDIGO

El código debe:

estar modularizado
tener comentarios importantes
usar buenas prácticas
evitar lógica duplicada
usar nombres claros
ser fácil de escalar
ser fácil de mantener
IMPORTANTE

NO generar una aplicación básica.

La aplicación debe verse:

moderna
profesional
rápida
fluida
premium
visualmente atractiva

Priorizar:

arquitectura limpia
escalabilidad
diseño moderno
experiencia de usuario
separación de responsabilidades

# SEGURIDAD Y AUTENTICACIÓN

Implementar autenticación segura usando:
- JWT Authentication
- bcrypt para hash de contraseñas
- Middleware de autenticación
- Protección de rutas privadas
- Validaciones robustas

# REGLAS DE CONTRASEÑA

La contraseña del usuario debe cumplir obligatoriamente con:

- Mínimo 8 caracteres
- Al menos una letra mayúscula
- Al menos una letra minúscula
- Al menos un carácter especial


Ejemplos inválidos:
- 12345678
- password
- PASSWORD123

# HASH DE CONTRASEÑAS

Las contraseñas NO deben almacenarse en texto plano.

Implementar:
- Hash seguro usando bcrypt
- Salt automático
- Comparación segura de contraseñas

Ejemplo:
```js
const hashedPassword = await bcrypt.hash(password, 10);


EL ARCHIVO instrcciones.md este en la lista del gitignore
que en README.md no coloque correos y contraseñas 