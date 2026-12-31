# Contribuir a Slopendium

Gracias por echar una mano. Vale igual un arreglo de una línea que una función nueva.

## Antes de escribir código

- **Fallos:** abre una incidencia con lo que hiciste, lo que esperabas y lo que pasó. Si es de seguridad, no la publiques: escribe en privado a quien mantiene el repositorio.
- **Ideas grandes:** cuéntalas antes en una incidencia, para no trabajar en balde.

## Preparar el entorno

Sigue «Arrancar en local» del [README](README.md). Para los tests con base de datos, crea una aparte con «test» en el nombre:

```sh
docker compose exec db createdb -U slopendium slopendium_test
export TEST_DATABASE_URL="postgres://slopendium:cambiaestaclave@localhost:5432/slopendium_test"
DATABASE_URL="$TEST_DATABASE_URL" npm run db:migrate
npm test
```

Sin `TEST_DATABASE_URL` se ejecutan solo los que no la necesitan.

## Antes de enviar el cambio

```sh
npm run format && npm run typecheck && npm run lint && npm test && npm run build
```

## Dónde está cada cosa

| Carpeta                        | Contenido                                                 |
| ------------------------------ | --------------------------------------------------------- |
| `src/app`                      | Páginas y rutas                                           |
| `src/components`               | Interfaz, por zonas del sitio                             |
| `src/server`                   | Consultas y acciones. Aquí se comprueban los permisos     |
| `src/lib/validation`           | Esquemas Zod, compartidos por el formulario y el servidor |
| `src/db/schema.ts` y `drizzle` | Tablas y migraciones                                      |
| `messages`                     | Todos los textos visibles                                 |
| `cloudflare`                   | Publicación en Cloudflare                                 |
| `test`                         | Tests                                                     |

## Reglas de la casa

- **Textos:** van en `messages`, nunca en los componentes, y en todos los idiomas. `messages/en.ts` es la referencia. En componentes normales usa `useDictionary()` de `#dictionary`; en los `async`, `await getDictionary()`. Las fechas y los números llevan siempre el `locale`. Si no dominas un idioma, dilo en el cambio y alguien lo repasará.
- **Permisos y límites:** toda acción que escriba pasa por `withUser` (o comprueba sesión, permiso y `rateLimit`). Ocultar un botón no protege nada.
- **Datos de usuarios:** se validan con Zod en el servidor. Los enlaces pasan por `optionalUrl` y el Markdown, por el componente `Markdown`.
- **Contadores:** se recalculan dentro de una transacción que bloquea la fila, no se suman a mano.
- **Base de datos:** cambia `src/db/schema.ts` y ejecuta `npm run db:generate -- --name lo_que_hace`. No edites una migración ya publicada.
- **Accesibilidad:** todo se puede usar con teclado, con lector de pantalla y con el movimiento reducido.
- **Dibujos:** las cajas, cartuchos y casetes son diseños propios. No añadas logos ni personajes ajenos.

Al enviar un cambio aceptas que se publique con la [licencia MIT](LICENSE).
