# Pendientes y límites conocidos

## Decisiones del negocio

1. **Moneda, IVA y envío para Colombia.** Las direcciones ya son colombianas, pero los precios siguen en pesos mexicanos (MXN), con IVA del 16 %, envío de $99 y envío gratis desde $1,000. Hay que definir COP, IVA, tarifas y precios. Se cambia en `backend/src/controllers/orderController.js` y `frontend/src/utils/pricing.js`.
2. **Qué puede hacer VENDEDOR.** Tiene permisos definidos, pero sin efecto. O se le abren productos y pedidos, o se elimina el rol.
3. **USUARIO y CLIENTE son equivalentes.** Se puede dejar solo uno.
4. **Imágenes en Git.** `mi-tienda/backend/public/uploads` contiene capturas de pantalla personales versionadas en un repositorio público.

## Antes de publicar

- Probar Docker con PostgreSQL.
- Obtener las credenciales de Google y probar el acceso con una cuenta real (pasos en el README).
- Pasar de `db push` a migraciones de Prisma, para no arriesgar datos reales.
- Poner HTTPS y copias de seguridad de la base de datos y de `uploads`.
- Exponer solo nginx: el límite de intentos confía en la IP que envía el proxy.
- Configurar `ADMIN_EMAIL` antes de abrir el registro: si alguien ya registró ese email, pasaría a SUPERADMIN con su propia contraseña.

## Funciones que faltan

- Pago en línea, recuperación de contraseña, verificación de email y avisos por correo.
- Páginas legales: privacidad, términos y devoluciones.
- Gestión de categorías en el panel: la API existe y el formulario de producto solo permite crearlas.
- Tallas y colores, reseñas y cupones.

## Límites técnicos

- Borrar un usuario borra sus pedidos y altera las ventas históricas. Solo es posible por API, no desde el panel.
- Los tokens se guardan en `localStorage`: un fallo de XSS podría leerlos.
- Una cuenta con contraseña no puede enlazarse después con Google, y una de Google no puede ponerse contraseña.
- `npm audit` avisa de `minimatch`, que solo usa `nodemon` en desarrollo; aún no hay corrección.
- El registro revela si un email ya existe.
- El carrito y los favoritos viven en el navegador, no en la cuenta.
- Los importes se guardan como decimales (`Float`), redondeados a dos cifras.
- Las métricas se calculan en memoria: con decenas de miles de pedidos conviene pasarlas a SQL.
- Una imagen subida cuyo producto no llega a guardarse queda huérfana en `uploads`.
- `asyncHandler`, `authorizeRoleChange`, `useCart.js` y `useDebounce.js` no se usan.

## Diferencias con `instrcciones.md`

- Pide ejecutar `prisma db push` al arrancar: se hace en Docker, pero en local es un paso manual.
- Pide PostgreSQL: en local se usa SQLite.
- Pide una capa de servicios completa: solo direcciones y métricas la tienen.
