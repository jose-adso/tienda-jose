# Roles y permisos

Hay cinco roles. El registro siempre crea cuentas con rol **USUARIO**, aunque la petición pida otro.

| Capacidad | Visitante | USUARIO | CLIENTE | VENDEDOR | ADMINISTRADOR | SUPERADMIN |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Ver productos y categorías, buscar, filtrar | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Carrito y favoritos (se guardan en el navegador) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Comprar, ver y cancelar sus pedidos | — | ✅ | ✅ | ✅ | ✅ | ✅ |
| Gestionar su perfil, contraseña y direcciones | — | ✅ | ✅ | ✅ | ✅ | ✅ |
| Ver el resumen de ventas de toda la tienda | — | — | — | — | ✅ | ✅ |
| Publicar productos con imágenes, y editar o borrar los propios | — | — | — | ✅ | ✅ | ✅ |
| Ver sus ventas y cambiar el envío de los productos que subió | — | — | — | ✅ | ✅ | ✅ ³ |
| Editar o borrar productos de cualquiera; gestionar categorías | — | — | — | — | ✅ | ✅ |
| Consultar todos los pedidos, sin modificarlos | — | — | — | — | ✅ | ✅ |
| Ver, editar y borrar usuarios | — | — | — | — | ✅ ¹ | ✅ |
| Asignar roles | — | — | — | — | ✅ ¹ | ✅ |
| Probar la tienda con otro rol | — | — | — | — | — | ✅ ² |

¹ Excepto sobre superadministradores: no puede crearlos, editarlos ni borrarlos.
² En producción solo si `ENABLE_ROLE_SWITCH=true`. La cuenta de `ADMIN_EMAIL` siempre puede volver a su rol.
³ También atiende los productos de la tienda, los que no tienen vendedor.

Sin sesión la API responde `401`; con sesión pero sin permiso, `403`.

## Detalles que conviene saber

- **El envío solo lo cambia quien subió el producto.** Los administradores ven el estado de cada parte, pero la API les responde `403` si intentan cambiar la de otra persona. En «Mis ventas» gestionan únicamente lo que hayan publicado ellos.
- **Un vendedor no ve nada de los demás:** ni sus productos en el panel, ni sus ventas, ni el total del pedido o el email del cliente. Sí ve el nombre y la dirección, que necesita para enviar.
- USUARIO y CLIENTE pueden hacer exactamente lo mismo.
- El rol se lee de la base de datos en cada petición: un cambio se aplica al instante, sin esperar a que caduque el token.
- Los pedidos y las direcciones son privados: pedir los de otra persona devuelve `404`. El administrador ve los pedidos ajenos solo por `/api/orders/all`.
- Nadie puede borrar su propia cuenta desde la API, ni quitar el rol al último administrador.
- El superadministrador se crea al arrancar el backend con `ADMIN_EMAIL` y `ADMIN_PASSWORD`. Si ya existe una cuenta con ese email, pasa a SUPERADMIN y conserva su contraseña.

## Cómo se comprueba

`mi-tienda/backend/test/roles.test.js` prueba **cada ruta con cada rol**. Si se añade una ruta sin declarar quién puede usarla, la prueba falla. `mi-tienda/frontend/e2e/roles.test.js` repite los recorridos en Chrome.
