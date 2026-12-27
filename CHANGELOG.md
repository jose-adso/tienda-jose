# Historial de cambios

## Sin publicar

### Añadido
- `npm run db:demo` simula 10 vendedores con 40 productos, clientes, ventas de 6 meses, chats y avisos.
- Sección «Vendedores» para administradores: filtro por vendedor, con sus ventas y lo que ha publicado. Gráficos de ventas diarias, semanales y mensuales, estado de los envíos, más vendidos, publicaciones recientes y novedades.
- Campana de notificaciones con un solo sonido breve: mensajes, ventas, cancelaciones y cambios de envío.
- Chat entre el cliente y quien vende el producto, desde la página del producto o el pedido, y chat con la administración.
- El superadministrador cambia de rol desde la barra de navegación, también en producción, y siempre puede volver.
- Vendedores: cada uno publica sus productos y ve solo sus ventas, con unidades e ingresos por producto.
- El envío se sigue por producto, con el estado nuevo «En reparto». El cliente ve el de cada uno.
- Si un vendedor cancela su parte, el stock vuelve y el cliente deja de pagarla.
- Los administradores ven quién vende y cómo va cada envío.

### Cambiado
- El superadministrador ya no es visible para nadie más, tampoco para los administradores.
- `ENABLE_ROLE_SWITCH` ya no existe. `POST /api/auth/switch-role` ya no devuelve tokens: siguen valiendo los actuales.
- Límite general de la API en producción: 3000 peticiones cada 15 minutos por IP (antes 600), por las consultas del chat.
- **Los administradores ya no cambian el estado de los pedidos**, salvo de los productos que ellos publican.
- Al actualizar una base existente, después de `npx prisma db push` hay que copiar el estado a los productos una sola vez: `UPDATE "OrderItem" SET "status" = (SELECT "status" FROM "Order" WHERE "Order"."id" = "OrderItem"."orderId");`

### Corregido
- El panel se quedaba en blanco al cambiar de sección en navegadores recientes, como Brave.

## 26 de diciembre de 2026: pesos colombianos (`7d788b9`)

### Cambiado
- Precios en pesos colombianos (COP), sin centavos: la API rechaza precios con decimales.
- IVA del 19 % (antes 16 %), envío de $15.000 y gratis si el subtotal supera $200.000.
- Fechas y números con formato de Colombia.

## 26 de diciembre de 2026: panel, direcciones y Google (`2d40c57`)

### Añadido
- Panel de administración con métricas, pedidos, productos y usuarios, y `GET /api/stats`.
- Registro con dirección de residencia, departamento y municipio.
- Direcciones guardadas: varias por cuenta, una predeterminada que el checkout propone, y opción de escribir otra.
- Registro e inicio de sesión con Google desde ambas pantallas. Devuelve a la compra en curso. Necesita credenciales.
- Ventas ficticias para ver el panel con datos: `npm run db:demo`.
- Pruebas de cada ruta con cada rol, recorridos en Chrome y revisión de accesibilidad.
- Configuración de ESLint: `npm run lint` estaba documentado, pero fallaba.
- Documentación en `docs/` y este historial.

### Cambiado
- Las cuentas nuevas tienen rol USUARIO (antes CLIENTE). Las existentes no cambian.
- El teléfono, el estado, el código postal y el país ya no se piden. Los pedidos antiguos se siguen viendo.
- **API:** `register` exige `address`; `shippingAddress` usa `name`, `address`, `department` y `city`.
- Nueva paleta: blanco, negro y grises, con azul, rojo y ámbar solo con significado.
- Las métricas agrupan los días con la hora de Colombia.

### Corregido
- Un pedido cancelado podía revivir si el administrador cambiaba su estado a la vez, y descuadraba el stock.
- Google daba acceso a cualquier cuenta con el mismo email, aunque nadie lo hubiera verificado.
- Si `ADMIN_EMAIL` tenía mayúsculas, el superadministrador no podía entrar.
- La subida de imágenes fallaba si no existía la carpeta `uploads`.
- Dos respuestas de administración devolvían la dirección como texto en vez de objeto.
- Dependencias con avisos de seguridad (`qs`, `express`).

## 26 de diciembre de 2026 (`cffd3db`)

- **Seguridad:** cualquier cliente podía hacerse superadministrador; se aceptaban cantidades negativas; el login admitía coincidencias parciales; el token de renovación servía para entrar; cualquiera podía subir imágenes.
- **Funcionamiento:** crear pedidos y buscar daban error 500; el orden por precio iba al revés; el checkout y el panel no abrían.
- **Añadido:** detalle y cancelación de pedidos, panel de pedidos, cambio de contraseña, pruebas de API y `npm run dev`.
- **Frontend:** rediseño, modo oscuro y versión móvil. Se retiraron boletín, cupones y formulario de tarjeta, que no hacían nada.
- Docker Compose rehecho.

## 20 de diciembre de 2026 (`5eb3237`, `3f5220f`)

- Secretos obligatorios, credenciales por variables de entorno y bases SQLite fuera de Git.

## 29 de mayo y 18 de agosto de 2026 (`03ebe3b`, `4a565c0`)

- Primera versión de la tienda y arreglo del inicio.
