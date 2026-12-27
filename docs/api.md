# API

Base: `http://localhost:3000/api` en local.

- Autenticación: cabecera `Authorization: Bearer <accessToken>`.
- Respuesta correcta: `{ "success": true, "message"?, "data" }`.
- Error: `{ "success": false, "message", "errors"? }`.
- Listas: `?page=1&limit=20` (máximo 100) y `pagination` con `page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage`.

| Código | Significado |
|---|---|
| 400 | Datos inválidos |
| 401 | Falta la sesión o caducó |
| 403 | El rol no tiene permiso |
| 404 | No existe, o es de otra persona |
| 409 | Conflicto: duplicado, sin stock, o cambió mientras tanto |
| 429 | Demasiados intentos |

**Acceso:** *público*, *sesión* (cualquier cuenta) *vendedor* (VENDEDOR, ADMINISTRADOR y SUPERADMIN) o *admin* (ADMINISTRADOR y SUPERADMIN).

## Autenticación

| Ruta | Acceso | Descripción |
|---|---|---|
| `POST /api/auth/register` | público | `name`, `email`, `password`, `address: { address, department, city }` |
| `POST /api/auth/login` | público | `identifier` (email, o nombre si es único) y `password` |
| `POST /api/auth/refresh-token` | público | `refreshToken` → nuevo `accessToken` |
| `POST /api/auth/logout` | sesión | Revoca el `refreshToken` enviado |
| `GET /api/auth/profile` | sesión | Perfil propio |
| `PUT /api/auth/profile` | sesión | `name`, `avatar` (URL https). Ignora email y rol |
| `POST /api/auth/change-password` | sesión | `currentPassword`, `newPassword`. Cierra las demás sesiones |
| `POST /api/auth/switch-role` | SUPERADMIN | `role`. Ver [roles](roles.md) |
| `GET /api/auth/google` | público | Inicia sesión con Google; si la cuenta no existe, la crea |
| `GET /api/auth/google/callback` | público | Vuelta de Google. Redirige a `/login` con los tokens en el fragmento, o con `?error=` |

Contraseña: de 8 a 72 caracteres, con mayúscula, minúscula y símbolo. El access token dura 15 minutos y el refresh token 30 días.

## Direcciones

Cada persona gestiona solo las suyas. La primera es la predeterminada, y siempre hay exactamente una mientras quede alguna.

| Ruta | Acceso | Descripción |
|---|---|---|
| `GET /api/addresses` | sesión | La predeterminada va primero |
| `POST /api/addresses` | sesión | `name` (quién recibe), `address`, `department`, `city` (municipio), `isDefault?` |
| `PUT /api/addresses/:id` | sesión | Los mismos campos, completos |
| `DELETE /api/addresses/:id` | sesión | Si era la predeterminada, pasa a serlo la más reciente |

## Productos

Los importes son pesos colombianos (COP) enteros: `price` y `comparePrice` no admiten centavos.

| Ruta | Acceso | Descripción |
|---|---|---|
| `GET /api/products` | público | Filtros: `category` (slug), `minPrice`, `maxPrice`, `search`, `sortBy` (`price`, `name`, `createdAt`), `order` (`asc`, `desc`) |
| `GET /api/products/slug/:slug` | público | Incluye hasta 4 relacionados |
| `GET /api/products/mine` | vendedor | Los que subió, con `unitsSold` y `revenue`. Filtro `search` |
| `GET /api/products/:id` | público | |
| `POST /api/products` | vendedor | Queda a nombre de quien lo crea. `name`, `slug`, `description`, `price`, `categoryId`; opcionales `comparePrice`, `sku`, `stock`, `images` |
| `PUT /api/products/:id` | vendedor | Solo los campos que cambian. VENDEDOR: solo los suyos |
| `DELETE /api/products/:id` | vendedor | `409` si ya tiene pedidos. Borra sus imágenes si nadie más las usa. VENDEDOR: solo los suyos |

## Categorías

| Ruta | Acceso | Descripción |
|---|---|---|
| `GET /api/categories` | público | Con número de productos |
| `GET /api/categories/slug/:slug` | público | Con sus 10 productos más recientes |
| `POST /api/categories` | admin | `name`, `slug`, `description?`, `image?` |
| `PUT /api/categories/:id` | admin | `name` y `slug` obligatorios |
| `DELETE /api/categories/:id` | admin | `400` si tiene productos |

## Pedidos

| Ruta | Acceso | Descripción |
|---|---|---|
| `POST /api/orders` | sesión | `items: [{ productId, quantity }]`, `shippingAddress: { name, address, department, city }`, `paymentMethod` (`cash_on_delivery`, `bank_transfer`), `billingAddress?` |
| `GET /api/orders/my-orders` | sesión | Filtro `status` |
| `GET /api/orders/:id` | sesión | Solo los propios |
| `PATCH /api/orders/:id/cancel` | sesión | Solo propios y si ningún vendedor ha empezado |
| `GET /api/orders/sales` | vendedor | Sus ventas: solo sus productos, su importe y la dirección de envío. Filtros `status` y `search` |
| `GET /api/orders/all` | admin | Solo consulta, con el vendedor y el estado de cada producto. Filtros `status`, `userId`, `search` (número, nombre o email) |
| `PATCH /api/orders/:id/status` | vendedor | Cambia solo los productos que vende quien llama; `403` si no vende ninguno. `PENDING`, `PROCESSING`, `SHIPPED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED` |

Cada producto del pedido tiene su `status`. El del pedido es el de la parte más atrasada, sin contar lo cancelado. Si se cancela una parte, el total se recalcula sin ella; el envío no cambia.

El servidor fija precios, IVA (19 %) y envío ($15.000, gratis si el subtotal supera $200.000): lo que mande el navegador no cuenta. Cancelar devuelve el stock una sola vez y no se puede deshacer.

## Chat

`side` indica la bandeja: `customer` (por defecto, lo que pregunto) o `staff` (lo que me preguntan; `403` para clientes).

| Ruta | Acceso | Descripción |
|---|---|---|
| `GET /api/chats` | sesión | Conversaciones con mensajes, las más recientes primero. `side` |
| `POST /api/chats` | sesión | `productId`, para hablar con quien lo vende, o `support: true`, con la administración. Devuelve la que ya exista |
| `GET /api/chats/:id` | sesión | Últimos 200 mensajes; la marca como leída. `side`. `404` si no participa |
| `POST /api/chats/:id/messages` | sesión | `body`, hasta 1000 caracteres. `side` |

## Notificaciones

| Ruta | Acceso | Descripción |
|---|---|---|
| `GET /api/notifications` | sesión | Las 20 últimas y cuántas hay sin leer, según el rol activo |
| `PATCH /api/notifications/read` | sesión | Marca todas como leídas |

## Usuarios

Para un administrador, los superadministradores no existen: no salen en la lista y sus rutas responden `404`.

| Ruta | Acceso | Descripción |
|---|---|---|
| `GET /api/users` | admin | Filtro `search` |
| `GET /api/users/:id` | admin | Con sus pedidos |
| `PUT /api/users/:id` | admin | `name`, `email`, `avatar` |
| `PATCH /api/users/:id/role` | admin | `role` |
| `DELETE /api/users/:id` | admin | **Borra también sus pedidos**, y con ellos esas ventas |

## Métricas e imágenes

| Ruta | Acceso | Descripción |
|---|---|---|
| `GET /api/stats` | admin | `days` = 7, 30 o 90. Los pedidos cancelados no cuentan |
| `GET /api/stats/sellers` | admin | Por vendedor: `products`, `unitsSold`, `revenue`, `monthly` (6 meses), `topProducts` (5) y `byStatus` (envíos por estado). Sin IVA ni envío; lo cancelado solo cuenta en `byStatus`. `store` agrupa los productos de la tienda |
| `GET /api/stats/sellers/:id` | admin | `periods` (hoy, 7 y 30 días, con las ventas del periodo anterior) y `series` por `day` (30), `week` (12, desde el lunes) y `month` (12). `id` puede ser `store` |
| `GET /api/stats/sellers/:id/products` | admin | Lo que publicó, con lo vendido de cada producto. `days` = 1, 7 o 30 limita a lo reciente |
| `GET /api/stats/sellers/:id/activity` | admin | Novedades: publicaciones, ediciones, ventas, envíos y respuestas, sin el contenido de los chats |
| `POST /api/upload/image` | vendedor | Campo `image` |
| `POST /api/upload/images` | vendedor | Campo `images`, hasta 5 |

Imágenes jpg, png, gif o webp de hasta 5 MB. Se publican en `/uploads`.

`GET /api/health` indica si el servidor está activo.
