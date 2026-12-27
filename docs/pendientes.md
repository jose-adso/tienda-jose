# Pendientes y límites conocidos

## Decisiones del negocio

1. **Precios, IVA y envío definitivos.** Los precios de ejemplo, el envío ($15.000) y el envío gratis (desde $200.000) son provisionales. El IVA es el general del 19 % y se suma al pagar; falta confirmar con contabilidad la tarifa de cada producto y si el precio publicado debe incluirlo ya. Se cambia en `backend/src/controllers/orderController.js` y `frontend/src/utils/pricing.js`.
2. **Cobro y envío con varios vendedores.** El cliente hace un solo pago y paga un solo envío aunque compre a varios. Falta decidir cómo se reparten.
3. **USUARIO y CLIENTE son equivalentes.** Se puede dejar solo uno.
4. **Historial de Git.** Se retiraron las capturas de pantalla de `uploads`, pero siguen en commits antiguos. Hay que cambiar las contraseñas que mostraban y decidir si se reescribe el historial.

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

- Si un vendedor cambia de rol, nadie puede avanzar sus envíos hasta que lo recupere. Si se borra su cuenta, sus productos pasan a la tienda y los atiende el SUPERADMIN.
- Al cancelar una parte ya pagada por transferencia, la devolución se hace a mano.
- Los avisos solo llegan con la tienda abierta: no hay correo ni notificaciones del sistema.
- El navegador no permite sonidos hasta el primer clic en la página.
- El chat es solo texto, muestra los 200 últimos mensajes y lo inicia siempre el cliente.
- Las novedades de un vendedor empiezan cuando se instaló esta versión: lo anterior no se guardaba.
- Los avisos, mensajes y novedades no se borran con el tiempo.
- Borrar un usuario borra sus pedidos y altera las ventas históricas. Solo es posible por API, no desde el panel.
- Los tokens se guardan en `localStorage`: un fallo de XSS podría leerlos.
- Una cuenta con contraseña no puede enlazarse después con Google, y una de Google no puede ponerse contraseña.
- `npm audit` avisa de `minimatch`, que solo usa `nodemon` en desarrollo; aún no hay corrección.
- El registro revela si un email ya existe.
- El carrito y los favoritos viven en el navegador, no en la cuenta.
- Las métricas se calculan en memoria: con decenas de miles de pedidos conviene pasarlas a SQL.
- Una imagen subida cuyo producto no llega a guardarse queda huérfana en `uploads`.
- `asyncHandler`, `authorizeRoleChange`, `useCart.js` y `useDebounce.js` no se usan.

## Diferencias con `instrcciones.md`

- Pide ejecutar `prisma db push` al arrancar: se hace en Docker, pero en local es un paso manual.
- Pide PostgreSQL: en local se usa SQLite.
- Pide una capa de servicios completa: solo direcciones y métricas la tienen.
