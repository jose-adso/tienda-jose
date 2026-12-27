# Arquitectura

```
Navegador ── React (Vite, 5173) ── /api y /uploads ── Express (3000) ── Prisma ── SQLite
```

En Docker, nginx sirve la web compilada y reenvía `/api` y `/uploads` al backend, que usa PostgreSQL.

## Carpetas

```
tienda-jose/
├── dev.mjs                 arranca backend y frontend a la vez
├── docker-compose.yml
├── docs/                   esta documentación
├── CHANGELOG.md
└── mi-tienda/
    ├── backend/
    │   ├── prisma/schema.prisma   modelo de datos
    │   ├── seed.js, seed-demo.js  productos de ejemplo y tienda simulada
    │   ├── src/
    │   │   ├── server.js          arranque: secretos, categorías, roles y superadministrador
    │   │   ├── app.js             middleware y rutas
    │   │   ├── routes/            quién puede llamar a qué
    │   │   ├── controllers/       petición y respuesta
    │   │   ├── services/          lógica de pedidos, chat, avisos, direcciones y métricas
    │   │   ├── middleware/        sesión, permisos y errores
    │   │   └── utils/             validaciones, tokens, consultas
    │   ├── test/                  pruebas de la API
    │   └── testing/server.js      servidor temporal para las pruebas
    └── frontend/
        ├── e2e/                   recorridos en Chrome
        └── src/
            ├── routes/            páginas y protección por rol
            ├── pages/             una carpeta por pantalla; Admin/ es el panel
            ├── components/        piezas reutilizables
            ├── context/           sesión, carrito, favoritos y tema
            ├── services/api.js    llamadas a la API y renovación de sesión
            └── utils/             precios, roles, contraseñas, departamentos
```

`prisma/` y `prisma.config.ts` de la raíz son una copia antigua: la aplicación no los usa.

## Modelo de datos

| Modelo | Contenido |
|---|---|
| User | Cuenta y rol. `activeRole` es el rol que está usando un SUPERADMIN |
| Address | Direcciones guardadas de cada cuenta, una predeterminada |
| Category, Product | Catálogo. `sellerId` es quien subió el producto; vacío, es de la tienda. `images` es una lista JSON guardada como texto |
| Order, OrderItem | Pedido, con copia de la dirección y del precio del momento |
| Conversation, Message | Chat de un cliente sobre un producto o, sin producto, con la administración |
| Activity | Novedades de cada vendedor, desde que existe este registro |
| Notification | Avisos de la campana. `audience` indica con qué rol activo se ven |
| RefreshToken | Sesiones abiertas, para poder revocarlas |
| Company, CompanyMember, Role, Permission, RolePermission | Permisos por empresa. Se rellenan, pero hoy no deciden ningún acceso |

## Decisiones

- **El pedido copia la dirección.** Editar o borrar una dirección no altera pedidos anteriores.
- **El pedido es una transacción.** Precio y stock salen de la base de datos; si falla un producto, no se descuenta ninguno.
- **Dos tokens.** El de acceso caduca a los 15 minutos; el de renovación se guarda en la base de datos y se puede revocar.
- **Google no se une a cuentas con contraseña.** El registro no verifica el email: si se unieran, quien registrara antes un correo ajeno compartiría la cuenta. Se muestra un aviso para entrar con la contraseña. Las cuentas de Google se reconocen por su identificador, no por el email.
- **El envío va por producto.** Un pedido puede mezclar vendedores, así que cada `OrderItem` tiene su estado y `Order.status` se calcula: el de la parte más atrasada. Todos los cambios pasan por `services/orderService.js`.
- **Cambiar de rol no toca el rol real.** Solo cambia `activeRole`, y `authMiddleware` aplica el elegido. Así nadie puede degradar o borrar al SUPERADMIN mientras usa otro rol.
- **Chat y campana consultan cada pocos segundos** (5 y 15), sin WebSocket: menos piezas, a cambio de un pequeño retraso.
- **SQLite en local, PostgreSQL en Docker.** El Dockerfile cambia el proveedor del esquema al construir la imagen.
- **Tablas con `db push`, sin migraciones.** Sencillo mientras no haya datos reales; ver [pendientes](pendientes.md).

## Pantallas

| Ruta | Acceso |
|---|---|
| `/`, `/shop`, `/product/:slug`, `/cart`, `/login`, `/register` | público |
| `/checkout`, `/orders/:id`, `/profile`, `/messages` | sesión |
| `/admin/sales`, `/admin/messages`, `/admin/products` | vendedores y administradores |
| `/admin`, `/admin/orders`, `/admin/sellers`, `/admin/users` | administradores |

## Diseño

Interfaz en blanco, negro y grises puros para que el color lo pongan los productos. El azul marca enlaces y gráficos, el rojo solo rebajas y el ámbar solo avisos. Los tonos están en `frontend/tailwind.config.js`.

## Variables de entorno

Backend, en `mi-tienda/backend/.env`:

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Base de datos |
| `JWT_SECRET` | Obligatoria, 32 caracteres o más |
| `SESSION_SECRET` | Cookie temporal del inicio con Google |
| `JWT_EXPIRE`, `JWT_REFRESH_EXPIRE` | Duración de los tokens |
| `PORT`, `NODE_ENV` | Puerto y entorno |
| `CORS_ORIGIN`, `FRONTEND_URL` | Dirección de la web |
| `STORE_TIME_ZONE` | Zona horaria de las métricas, por defecto `America/Bogota` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Superadministrador inicial |
| `DEMO_PASSWORD` | Contraseña de las cuentas ficticias de `db:demo`, opcional |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URL` | Inicio con Google, opcional |

Frontend, en `mi-tienda/frontend/.env` (opcional): `VITE_API_URL` si la API está en otro dominio, `VITE_GOOGLE_CLIENT_ID` y `VITE_BANK_DETAILS`, que activa el pago por transferencia.
