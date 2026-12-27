# Tienda

Tienda en línea de calzado, ropa y accesorios, con panel de administración. React en el frontend; Node.js, Express y Prisma en el backend.

## Ponerla en marcha

Requiere Node.js 20.19 o superior.

```bash
npm run install:all
cp mi-tienda/backend/.env.example mi-tienda/backend/.env
```

Rellena en `.env` los secretos y los datos del administrador. Después:

```bash
cd mi-tienda/backend
npx prisma db push      # crea las tablas
npm run db:seed         # productos de ejemplo
cd ../..
npm run dev
```

- Tienda: http://localhost:5173
- Panel: http://localhost:5173/admin
- API: http://localhost:3000/api

El superadministrador se crea al arrancar, con `ADMIN_EMAIL` y `ADMIN_PASSWORD`. Puedes anotar esos datos en `README.local.md`, que Git ignora; nunca en este archivo. Las demás cuentas se crean desde la web, con rol USUARIO.

Para ver la tienda con 10 vendedores ficticios, sus productos, ventas y chats, en `mi-tienda/backend`: `npm run db:demo`. Cada ejecución los crea de nuevo; se borran con `npm run db:demo -- --clean`. Para entrar con sus cuentas, define `DEMO_PASSWORD` en `.env` antes de crearlos.

## Activar el acceso con Google

El botón «Continuar con Google» aparece en el inicio de sesión y en el registro cuando hay credenciales:

1. En [Google Cloud Console](https://console.cloud.google.com/apis/credentials), configura la pantalla de consentimiento y crea un «ID de cliente de OAuth» de tipo «Aplicación web».
2. En «URI de redireccionamiento autorizados» escribe `http://localhost:3000/api/auth/google/callback`. En producción, usa tu dominio con `/api/auth/google/callback`.
3. En `mi-tienda/backend/.env`, rellena `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GOOGLE_REDIRECT_URL` (la URI del paso 2).
4. En `mi-tienda/frontend/.env`, pon `VITE_GOOGLE_CLIENT_ID` con el mismo ID de cliente.
5. Reinicia `npm run dev`. En Docker basta con rellenar los dos primeros valores en el `.env` de la raíz.

El secreto no debe subirse a Git.

## Qué incluye

- **Tienda:** catálogo con búsqueda, filtros y orden, favoritos, carrito y modo oscuro.
- **Compra:** pago al recibir, y transferencia si se configura. Se envía a la dirección predeterminada, a otra guardada o a una nueva.
- **Cuenta:** registro con email o con Google, datos, direcciones, pedidos, favoritos y contraseña.
- **Vendedores:** publican sus productos, ven solo sus ventas y actualizan el envío.
- **Panel:** ventas, pedidos, productos con imágenes, usuarios y roles.

## Documentación

| Documento | Contenido |
|---|---|
| [Roles y permisos](docs/roles.md) | Qué puede hacer cada rol |
| [API](docs/api.md) | Todas las rutas |
| [Arquitectura](docs/arquitectura.md) | Carpetas, datos, decisiones y variables de entorno |
| [Pruebas](docs/pruebas.md) | Qué se comprueba y qué no |
| [Pendientes](docs/pendientes.md) | Decisiones abiertas y límites conocidos |
| [Historial](CHANGELOG.md) | Qué ha cambiado |

## Comandos

Desde la raíz:

| Comando | Uso |
|---|---|
| `npm run dev` | Backend y frontend en desarrollo |
| `npm test` | Pruebas de la API y del frontend |
| `npm run test:e2e` | Recorridos en Chrome, rol por rol |
| `npm run lint` | Revisión del código |
| `npm run build` | Compila el frontend |

En `mi-tienda/backend` también: `npm run db:push`, `db:seed`, `db:demo` y `db:studio`.

## Docker

```bash
cp .env.example .env    # rellena los valores
docker compose up -d --build
docker compose exec backend node seed.js    # opcional: productos de ejemplo
```

La tienda queda en http://localhost:8080, con PostgreSQL. En producción, pon HTTPS delante y define `PUBLIC_URL` con tu dominio. Esta configuración aún no se ha probado.

## Problemas frecuentes

- **El puerto 3000 o 5173 está ocupado:** ya hay una copia en marcha. Ciérrala antes de arrancar otra.
- **«Define JWT_SECRET en .env»:** falta el secreto o tiene menos de 32 caracteres. `.env.example` explica cómo generarlo.
- **`EPERM` al ejecutar Prisma en Windows:** detén el backend y repite el comando.
- **La web no refleja un cambio:** reinicia `npm run dev`.

## Licencia

[MIT](LICENSE)
