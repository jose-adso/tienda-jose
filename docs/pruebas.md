# Pruebas

Ninguna toca la base de datos de desarrollo: cada una crea la suya y la borra al terminar.

| Comando (desde la raíz) | Qué comprueba | Duración |
|---|---|---|
| `npm test` | API completa y cálculos del frontend | unos 15 s |
| `npm run test:e2e` | La tienda en Chrome, rol por rol | alrededor de 1 minuto |
| `npm run lint` | Errores de código en backend y frontend | unos 10 s |

`test:e2e` necesita Google Chrome. Con Edge: `E2E_BROWSER=msedge npm run test:e2e`.

## API (`mi-tienda/backend/test`)

| Archivo | Contenido |
|---|---|
| `roles.test.js` | Todas las rutas contra visitante y los cinco roles, privacidad de pedidos, cambios de rol, y que `docs/api.md` documente cada ruta |
| `features.test.js` | Registro, tokens, perfil, direcciones, categorías, productos, imágenes, estados de pedido y usuarios |
| `api.test.js` | Seguridad de sesión, totales, stock, cancelaciones, búsqueda y métricas |
| `sellers.test.js` | Varios vendedores: privacidad, envío por partes, cancelación parcial, totales, y administradores sin poder modificar |
| `chat.test.js` | Privacidad del chat, avisos, rol activo del superadministrador y que nadie más lo vea |
| `google.test.js` | Acceso completo contra un Google simulado: alta, regreso, email ya usado, email sin verificar y petición falsificada |
| `production.test.js` | Bloqueo tras 10 intentos, errores sin detalles internos y cambio de rol |

## Navegador (`mi-tienda/frontend/e2e`)

- **Visitante:** explora, filtra, llena el carrito y debe identificarse para comprar.
- **Usuario nuevo:** se registra con dirección, compra a la predeterminada, usa otra y gestiona varias.
- **Sesión:** credenciales erróneas, renovación automática, cambio de contraseña y cierre.
- **Google:** vuelve a la compra en curso y propone guardar la primera dirección. El regreso de Google es simulado.
- **CLIENTE y USUARIO:** compran, pero no ven ni abren el panel.
- **VENDEDOR:** ve solo sus ventas y productos, cambia el envío, y el cliente y el administrador ven el avance.
- **ADMINISTRADOR:** métricas, producto completo con imagen, consulta de pedidos y roles, sin tocar superadministradores.
- **SUPERADMIN:** asigna cualquier rol, y cambia el suyo desde la barra, en escritorio y móvil.
- **Chat y campana:** cliente, vendedor y administrador conversan; el aviso suena una sola vez.
- **Accesibilidad y móvil:** 24 pantallas en claro y oscuro con axe (WCAG A/AA) y a 375 px de ancho.

## Último resultado (26 de diciembre de 2026)

| Comprobación | Resultado |
|---|---|
| API | 367 de 367 |
| Cálculos del frontend | 4 de 4 |
| Recorridos en Chrome | 12 de 12 |
| Lint y compilación | Sin errores |
| Cobertura de la API | 92,75 % de las líneas, medida antes de añadir las pruebas de Google y del chat |
| `npm audit` | Frontend: 0. Backend: 2 avisos moderados, solo en `nodemon` (desarrollo) |

## Sin probar

- **Docker y PostgreSQL:** Docker no está instalado en el equipo de desarrollo.
- **Google real:** faltan credenciales; solo se ha probado contra un servidor simulado.
- **Transferencia bancaria** en el checkout, y navegadores distintos de Chrome.
- **Carga:** no se ha medido con muchos usuarios a la vez.
