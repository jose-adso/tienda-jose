# 🛍️ E-commerce Moderno - Tienda

Un e-commerce moderno y responsive construido con React + Vite en el frontend y Node.js + Express + Prisma en el backend.

## 🚀 Tecnologías

### Frontend
- ⚛️ **React 18** - UI library
- ⚡ **Vite** - Build tool
- 🎨 **Tailwind CSS** - Styling
- 🎬 **Framer Motion** - Animaciones
- 🧭 **React Router DOM** - Routing
- 🔄 **Axios** - HTTP client
- 📦 **React Icons** - Iconos
- 🔔 **React Hot Toast** - Notificaciones
- 🔐 **Context API** - State management

### Backend
- 🟢 **Node.js** - Runtime
- 🚂 **Express** - Framework
- 🗄️ **Prisma ORM** - Database ORM
- 🐘 **PostgreSQL** - Database
- 🔑 **JWT** - Authentication
- 🔒 **bcrypt** - Password hashing
- ✅ **Express Validator** - Validation
- 🛡️ **Helmet** - Security headers
- 🐳 **Docker** - Containerization

## 📁 Estructura del Proyecto

```
mi-tienda/
├── frontend/          # React + Vite App
│   ├── src/
│   │   ├── assets/          # Images, icons, fonts
│   │   ├── components/      # Reusable components
│   │   │   ├── layout/     # Layout components
│   │   │   ├── ui/         # UI components
│   │   │   ├── product/    # Product components
│   │   │   ├── cart/       # Cart components
│   │   │   └── animations/ # Animation components
│   │   ├── pages/          # Page components
│   │   ├── context/        # React contexts
│   │   ├── hooks/          # Custom hooks
│   │   ├── services/       # API services
│   │   ├── styles/         # CSS files
│   │   └── utils/          # Utilities
│   ├── Dockerfile
│   └── package.json
│
├── backend/           # Node.js + Express API
│   ├── prisma/
│   │   └── schema.prisma   # Database schema
│   ├── src/
│   │   ├── config/         # Database config
│   │   ├── controllers/    # Route controllers
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Custom middleware
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Utilities
│   │   ├── app.js          # Express app
│   │   └── server.js       # Server entry
│   ├── .env
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml
├── README.md
└── .gitignore
```

## 🛠️ Instalación y Configuración

### Prerrequisitos
- Node.js 18+ y npm
- Docker y Docker Compose
- PostgreSQL (si no usas Docker)

### 1. Clonar repositorio
```bash
git clone <repository-url>
cd mi-tienda
```

### 2. Configurar variables de entorno

#### Backend (.env)
```env
DATABASE_URL="postgresql://postgres:password123@localhost:5432/ecommerce_db?schema=public"
JWT_SECRET="tu-secreto-super-seguro-aqui"
JWT_EXPIRE="7d"
JWT_REFRESH_EXPIRE="30d"
PORT=5000
NODE_ENV="development"
CORS_ORIGIN="http://localhost:5173"
```

### 3. Instalar dependencias

#### Backend
```bash
cd backend
npm install
npx prisma generate
```

#### Frontend
```bash
cd frontend
npm install
```

### 4. Configurar base de datos

Con Docker (recomendado):
```bash
docker-compose up -d postgres
```

O manualmente:
```bash
# Crear base de datos PostgreSQL
createdb ecommerce_db

# Ejecutar Prisma
cd backend
npx prisma db push
```

### 5. Iniciar desarrollo

#### Opción A: Con Docker (recomendado - requiere Docker)
```bash
# Iniciar todos los servicios
docker-compose up

# O servicios específicos
docker-compose up postgres backend frontend
```

#### Opción B: Desarrollo local (SQLite - sin Docker)

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
# Servidor en http://localhost:3000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
# App en http://localhost:5173
```

## 🗄️ Base de Datos

### Modelos Prisma
- **User** - Usuarios
- **Category** - Categorías
- **Product** - Productos
- **Order** - Órdenes
- **OrderItem** - Items de orden
- **RefreshToken** - Tokens de refresh

### Comandos Prisma
```bash
# Generar cliente
npx prisma generate

# Push a base de datos
npx prisma db push

# Migraciones
npx prisma migrate dev --name init

# Studio (UI)
npx prisma studio

# Seed datos
npm run db:seed
```

## 🔐 Cuentas por Defecto

### Admin
Se crea al iniciar el backend con las variables `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `ADMIN_NAME` del archivo `.env`.

### Usuario Normal
Puedes registrarte desde la interfaz.

## 📦 API Endpoints

### Autenticación
- `POST /api/auth/register` - Registro
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/profile` - Perfil
- `PUT /api/auth/profile` - Actualizar perfil
- `POST /api/auth/refresh-token` - Refresh token

### Productos
- `GET /api/products` - Listar productos
- `GET /api/products/:id` - Obtener producto
- `GET /api/products/slug/:slug` - Obtener por slug
- `POST /api/products` - Crear (admin)
- `PUT /api/products/:id` - Actualizar (admin)
- `DELETE /api/products/:id` - Eliminar (admin)

### Categorías
- `GET /api/categories` - Listar categorías
- `GET /api/categories/slug/:slug` - Obtener por slug
- `POST /api/categories` - Crear (admin)
- `PUT /api/categories/:id` - Actualizar (admin)
- `DELETE /api/categories/:id` - Eliminar (admin)

### Órdenes
- `GET /api/orders/my-orders` - Mis órdenes
- `GET /api/orders/:id` - Obtener orden
- `POST /api/orders` - Crear orden
- `PATCH /api/orders/:id/cancel` - Cancelar orden
- `GET /api/orders/all` - Todas (admin)
- `PATCH /api/orders/:id/status` - Actualizar estado (admin)

### Usuarios (Admin)
- `GET /api/users` - Listar usuarios
- `GET /api/users/:id` - Obtener usuario
- `PUT /api/users/:id` - Actualizar usuario
- `DELETE /api/users/:id` - Eliminar usuario
- `PATCH /api/users/:id/role` - Cambiar rol

## 🎨 Características

### Frontend
✅ Home moderna con banner animado
✅ Catálogo de productos con grid responsive
✅ Filtros por categoría y rango de precio
✅ Búsqueda de productos
✅ Vista de producto con galería de imágenes
✅ Carrito de compras deslizable (drawer)
✅ Página de checkout con 3 pasos
✅ Login y registro con validaciones
✅ Perfil de usuario con pestañas
✅ Dark mode toggle
✅ Skeleton loaders
✅ Toast notifications
✅ Animaciones con Framer Motion
✅ Responsive completo (mobile, tablet, desktop)
✅ Navbar responsive con menú hamburguesa
✅ Footer moderno con newsletter

### Backend
✅ API REST completa
✅ CRUD de productos
✅ CRUD de categorías
✅ CRUD de usuarios
✅ CRUD de órdenes
✅ JWT Authentication
✅ Refresh tokens
✅ Middleware de autenticación
✅ Middleware de manejo de errores
✅ Validaciones con express-validator
✅ Rate limiting
✅ Helmet security headers
✅ CORS configurado
✅ Logging con Winston
✅ Prisma ORM con PostgreSQL
✅ Auto-creación de tablas

## 🐳 Despliegue con Docker

### Desarrollo
```bash
# Iniciar todos los servicios
docker-compose up

# Iniciar en background
docker-compose up -d

# Ver logs
docker-compose logs -f

# Parar
docker-compose down

# Parar y eliminar volúmenes
docker-compose down -v
```

### Producción

1. **Configurar variables de entorno:**
   ```bash
   cp backend/.env.example backend/.env
   # Editar .env con valores de producción
   ```

2. **Modificar docker-compose.prod.yml** para producción:
   - Cambiar puertos
   - Configurar SSL
   - Ajustar variables de entorno

3. **Deploy con Docker Compose:**
```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Despliegue en Coolify

1. Conectar repositorio a Coolify
2. Coolify detectará `docker-compose.yml`
3. Configurar variables de entorno en el panel de Coolify
4. Desplegar

**Configuración para Coolify:**
- Añadir todas las variables de entorno del backend
- Configurar volúmenes persistentes para PostgreSQL
- Exponer puertos: 80, 443, 5000
- Configurar health checks

## 🔧 Scripts Útiles

### Backend
```bash
npm run dev          # Desarrollo con nodemon
npm start            # Producción
npm run db:push      # Push schema a DB
npm run db:migrate   # Crear migración
npm run db:studio    # Abrir Prisma Studio
npm run lint         # Linting
npm run format       # Formatear código
```

### Frontend
```bash
npm run dev          # Servidor desarrollo
npm run build        # Build producción
npm run preview      # Preview build
npm run lint         # Linting
npm run format       # Formatear código
```

## 🧪 Testing

Para agregar tests (recomendado agregar Jest/Vitest):
```bash
# Backend
cd backend
npm install -D jest supertest

# Frontend
cd frontend
npm install -D vitest @testing-library/react
```

## 📱 Responsive Breakpoints

- **Mobile:** < 640px
- **Tablet:** 640px - 1024px
- **Desktop:** > 1024px

## 🎯 Optimizaciones

- **Code splitting** con React.lazy
- **Lazy loading** de imágenes
- **Skeleton loaders** para mejor UX
- **Gzip compression** en nginx
- **Cache headers** para assets estáticos
- **Database indexes** definidos en Prisma
- **Connection pooling** en PostgreSQL

## 🔒 Seguridad

- JWT con refresh tokens
- bcrypt para hashing de passwords
- Rate limiting en endpoints sensibles
- Helmet para headers de seguridad
- Validación de entrada en todos los endpoints
- CORS configurado
- SQL injection protegido con Prisma
- XSS protection

## 🎉 ¡Proyecto Ejecutándose!

El proyecto está listo y funcionando:

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000/api
- **Health Check**: http://localhost:3000/api/health

### Credenciales de acceso:
- **Admin**: admin@tienda.com / admin123
- **Usuario regular**: Regístrate desde la interfaz

### Datos incluidos:
- ✅ 4 categorías (Hombre, Mujer, Accesorios, Calzado)
- ✅ 8 productos de ejemplo con imágenes
- ✅ Usuario administrador creado automáticamente
- ✅ Base de datos SQLite (sin necesidad de PostgreSQL)

## 🐛 Troubleshooting

### Puerto 5173 ya en uso
```bash
# Cambiar puerto en vite.config.js
export default defineConfig({
  server: { port: 3000 }
})
```

### Error conexión PostgreSQL
```bash
# Verificar que PostgreSQL está corriendo
docker-compose ps postgres

# Ver logs
docker-compose logs postgres
```

### Error "Cannot find module"
```bash
# Reinstalar dependencias
rm -rf node_modules package-lock.json
npm install
```

### Frontend no conecta al backend
```bash
# Verificar que el proxy en vite.config.js esté correcto
# O configurar CORS en backend
```

## 📚 Documentación Adicional

- [Prisma Docs](https://www.prisma.io/docs)
- [React Router](https://reactrouter.com)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Framer Motion](https://www.framer.com/motion)
- [Express](https://expressjs.com/)

## 🤝 Contribuir

1. Fork el proyecto
2. Crear rama feature (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

---

**¡Gracias por usar este e-commerce template!** 🎉
