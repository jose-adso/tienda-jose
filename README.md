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
- 🐘 **SQLite** en local, **PostgreSQL** en Docker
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

## 🛠️ Instalación y ejecución

Requiere Node.js 20+.

```bash
npm run install:all
cp mi-tienda/backend/.env.example mi-tienda/backend/.env   # rellena los secretos y el administrador
cd mi-tienda/backend && npx prisma db push && npm run db:seed && cd ../..
npm run dev
```

- Tienda: http://localhost:5173
- API: http://localhost:3000/api

En local se usa SQLite, sin instalar nada más.

### Pruebas

```bash
npm test
```

Usan una base de datos temporal; no tocan la de desarrollo.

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
- `POST /api/auth/change-password` - Cambiar contraseña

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
✅ Checkout con pago al recibir (y transferencia opcional)
✅ Login y registro con validaciones
✅ Perfil de usuario con pestañas
✅ Dark mode toggle
✅ Skeleton loaders
✅ Toast notifications
✅ Animaciones con Framer Motion
✅ Responsive completo (mobile, tablet, desktop)
✅ Navbar responsive con menú hamburguesa
✅ Detalle y cancelación de pedidos
✅ Panel de administración de productos y pedidos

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

```bash
cp .env.example .env   # rellena los valores
docker compose up -d --build
docker compose exec backend node seed.js   # opcional: productos de ejemplo
```

La tienda queda en http://localhost:8080. Usa PostgreSQL y solo expone el frontend, que hace de proxy de `/api` y `/uploads`.
En producción pon HTTPS delante y define `PUBLIC_URL` con tu dominio.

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

## 🐛 Troubleshooting

### Puerto 5173 ya en uso
```bash
# Cambiar puerto en vite.config.js
export default defineConfig({
  server: { port: 3000 }
})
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
