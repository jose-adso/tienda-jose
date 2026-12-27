# Roles y permisos

Hay cinco roles. El registro siempre crea cuentas con rol **USUARIO**, aunque la petición pida otro.

| Capacidad | Visitante | USUARIO | CLIENTE | VENDEDOR | ADMINISTRADOR | SUPERADMIN |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Ver productos y categorías, buscar, filtrar | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Carrito y favoritos (se guardan en el navegador) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Comprar, ver y cancelar sus pedidos | — | ✅ | ✅ | ✅ | ✅ | ✅ |
| Gestionar su perfil, contraseña y direcciones | — | ✅ | ✅ | ✅ | ✅ | ✅ |
| Entrar al panel `/admin` y ver métricas | — | — | — | — | ✅ | ✅ |
| Crear, editar y borrar productos y categorías; subir imágenes | — | — | — | — | ✅ | ✅ |
| Ver todos los pedidos y cambiar su estado | — | — | — | — | ✅ | ✅ |
| Ver, editar y borrar usuarios | — | — | — | — | ✅ ¹ | ✅ |
| Asignar roles | — | — | — | — | ✅ ¹ | ✅ |
| Probar la tienda con otro rol | — | — | — | — | — | ✅ ² |

¹ Excepto sobre superadministradores: no puede crearlos, editarlos ni borrarlos.
² En producción solo si `ENABLE_ROLE_SWITCH=true`. La cuenta de `ADMIN_EMAIL` siempre puede volver a su rol.

Sin sesión la API responde `401`; con sesión pero sin permiso, `403`.

## Detalles que conviene saber

- **USUARIO, CLIENTE y VENDEDOR pueden hacer hoy exactamente lo mismo.** La base de datos guarda permisos para VENDEDOR (`products.write`, `orders.write`…), pero ninguna ruta los consulta. Ver [pendientes](pendientes.md).
- El rol se lee de la base de datos en cada petición: un cambio se aplica al instante, sin esperar a que caduque el token.
- Los pedidos y las direcciones son privados: pedir los de otra persona devuelve `404`. El administrador ve los pedidos ajenos solo por `/api/orders/all`.
- Nadie puede borrar su propia cuenta desde la API, ni quitar el rol al último administrador.
- El superadministrador se crea al arrancar el backend con `ADMIN_EMAIL` y `ADMIN_PASSWORD`. Si ya existe una cuenta con ese email, pasa a SUPERADMIN y conserva su contraseña.

## Cómo se comprueba

`mi-tienda/backend/test/roles.test.js` prueba **cada ruta con cada rol**. Si se añade una ruta sin declarar quién puede usarla, la prueba falla. `mi-tienda/frontend/e2e/roles.test.js` repite los recorridos en Chrome.
