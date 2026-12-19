# NEUMA

[English](./README.md) · **Español**

[![CI](https://github.com/El-Vitas/neuma/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/El-Vitas/neuma/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![MCP server](https://img.shields.io/badge/MCP-server-111111)

**Neural Enterprise Unified Memory & Agents.** El cerebro de la empresa: cada bloque es una neurona, cada enlace una sinapsis, y los agentes piensan con él.

https://github.com/user-attachments/assets/04d71b3c-a57b-44cc-9eb9-a5b708c616dc

NEUMA es la memoria interna de una organización. Todo es un bloque, incluso la página: espacios con páginas que se editan en vivo entre varias personas, colecciones con vistas, búsqueda de texto completo y retroenlaces. Los agentes de IA trabajan en ella como una persona más, a través de un servidor MCP con los mismos permisos que la aplicación.

**Primero los agentes.** NEUMA se diseña antes para agentes de IA que para personas. No basta con que un agente pueda hacer lo mismo que una persona: NEUMA inventa herramientas, algoritmos y estructuras pensadas para cómo trabaja un agente, con contexto preciso y citable, cambios desde su última visita y acciones que se pueden previsualizar. El portal existe y se usa, pero el producto es una memoria con la que los agentes piensan (ver «Product Principle: Agent First» en `AGENTS.md`).

Para los agentes, NEUMA es una arquitectura de memoria unificada (*Neural Enterprise Unified Memory Architecture*): cada conocimiento tiene un id estable que se puede citar, se enlaza con otros y se encuentra con una búsqueda, y cada agente solo ve lo que puede leer la persona dueña de su token.

El nombre también viene de los neumas, la primera notación musical: signos pequeños que, juntos, forman el canto. Aquí cada bloque es un neuma.

Cada despliegue atiende a una sola organización, y solo entran las personas a las que un administrador les crea una cuenta.

## Funcionalidades

Todo lo que se ve aquí es la aplicación real, grabada con datos de prueba.

### Escritura

Se escribe como en cualquier editor moderno, y cada cosa que se escribe es un bloque.

![Escribir con formato, menciones y una lista de tareas](docs/assets/readme/escritura.gif)

- Atajos de Markdown mientras se escribe: `##` para un encabezado, `-` para una lista, `/` para el menú de bloques.
- Negrita, cursiva, subrayado, tachado, código, color de texto y resaltado, con una barra de formato al seleccionar.
- Menciones de páginas, personas y fechas con `@`, y enlaces.
- Emoji y fórmulas dentro del texto.
- Pegar contenido de otra parte conservando su estructura.
- Buscar dentro de la página, ver su índice y guardar sin apretar nada.

### Bloques

Una página es un árbol de bloques, y cualquier bloque admite las mismas acciones.

![Columnas con un bloque de código y un video incrustado](docs/assets/readme/bloques-columnas.png)

![Diagrama de arquitectura dibujado con los logos de cada producto](docs/assets/readme/bloques-diagrama.png)

![Tabla, fórmula en LaTeX y lista de tareas](docs/assets/readme/bloques-tabla.png)

- **Tipos:** párrafo, encabezados, listas con viñetas, numeradas y de tareas, desplegable, cita, divisor, destacado, código, tabla, imagen, archivo adjunto, PDF, video y audio, incrustados (YouTube, Vimeo, Loom, Figma), marcadores, diagramas Mermaid con logos de productos, fórmulas LaTeX, índice de la página, columnas, subpágina, enlace a otra página, colección, bloque sincronizado y botón.
- **Acciones sobre cualquier bloque:** crearlo en cualquier punto, seleccionar varios, moverlo con el mouse o el teclado, anidarlo, convertirlo en otro tipo, duplicarlo, colorearlo, enlazar a ese bloque, comentarlo, llevarlo a otra página, convertirlo en página y deshacer cualquier cambio.
- Un bloque que la aplicación no entiende se conserva tal cual.

### Colecciones

Una página puede tener propiedades, y sus páginas hijas se ven como filas.

![Una colección vista como tabla, tablero, lista, calendario y galería](docs/assets/readme/colecciones.gif)

- Vistas de tabla, tablero, lista, galería y calendario sobre los mismos datos, y varias vistas por colección.
- Filtrar, ordenar, agrupar, buscar dentro y elegir qué columnas se muestran.
- Gráficos sobre los datos de la colección.
- Editar varias filas a la vez y reordenar arrastrando.
- Propiedades de texto, número, selección simple y múltiple, personas, fecha y casilla.
- Cada fila es una página completa, con su propio contenido.

### Páginas y navegación

![Búsqueda de texto completo con el fragmento que coincide](docs/assets/readme/busqueda.png)

![Buscador rápido con Ctrl+K](docs/assets/readme/buscador-rapido.png)

- Árbol lateral con todos los espacios, que se reordena arrastrando.
- Páginas anidadas sin límite, con ícono, portada y migas de pan.
- Mover, duplicar, papelera, recuperar y borrar para siempre.
- Favoritas, recientes y acciones sobre varias páginas a la vez.
- Búsqueda de texto completo por página y por bloque, con filtros por espacio, tipo, autor, fecha y páginas verificadas.
- Buscador rápido con el teclado, vista previa de una página sin abrirla y abrir una página al lado.
- Bloquear una página para que no se edite por accidente y marcarla como verificada.
- Exportar una página a Markdown, o varias en un archivo comprimido con sus adjuntos y enlaces.

### Colaboración

Dos personas escriben en la misma página y cada una ve lo que hace la otra.

![Edición en vivo: lo que se escribe en modo oscuro aparece al instante en la otra pantalla](docs/assets/readme/edicion-en-vivo.gif)

![Conversación sobre unas palabras de un bloque](docs/assets/readme/comentarios.png)

![Historial de versiones de una página](docs/assets/readme/historial.png)

- Edición en vivo con presencia: se ve quién está en la página.
- Comentarios sobre un bloque o sobre unas palabras de él, con respuestas, menciones y cierre de la conversación.
- Historial de versiones, con la opción de restaurar una anterior.
- Espacios internos, restringidos o privados.

### Agentes

Un agente de IA trabaja en NEUMA como una persona más, por un servidor MCP, y nunca puede más que la persona dueña de su token.

![Un agente escribe por MCP y la página se actualiza en vivo para quien la está mirando](docs/assets/readme/agente.gif)

![Permisos de un token: un espacio, lectura y escritura, 90 días](docs/assets/readme/token-permisos.png)

- Servidor MCP en `/api/v1/mcp` con unas 37 herramientas: buscar, leer, escribir y mover bloques, filas, vistas, plantillas, comentarios, papelera, archivos, íconos para diagramas y prueba de fórmulas.
- Tokens con alcance por todos los espacios, un espacio o una página, con nivel de lectura, escritura, completo o personalizado, y vencimiento.
- Cada conocimiento tiene un id estable que el agente puede citar.
- Cada acción de un agente queda registrada, y los administradores ven y revocan los tokens de todos.

La lista completa de lo que NEUMA debe hacer, con lo que ya está probado, está en `docs/scope/verification/`.

## Cómo funciona

```mermaid
flowchart LR
  person["Persona en el portal<br/>Next.js, caché en IndexedDB"] -->|REST y canal en vivo| services
  agent["Agente de IA"] -->|MCP con un token de alcance limitado| services
  subgraph backend["Backend: NestJS sobre su adaptador Node y Bun"]
    services["Un solo conjunto de servicios<br/>permisos, versiones, auditoría"]
  end
  services --> db[("PostgreSQL 18<br/>bloques y búsqueda de texto completo")]
  services -->|avisos de cambios| person
```

La persona y el agente pasan por los mismos servicios, así que un agente nunca puede hacer lo que no podría la persona dueña de su token.

## Decisiones de ingeniería

Cada decisión queda escrita como ADR en `docs/architecture/adr/`, con las alternativas que se descartaron. Estas son las que dan forma al producto:

- **Todo es un bloque, incluso la página** ([ADR 021](docs/architecture/adr/021-everything-is-a-block.md)). Permisos, movimientos, enlaces, versiones y papelera se resuelven una sola vez para todos los bloques, en vez de una vez para las páginas y otra para su contenido. La búsqueda y los retroenlaces se leen de los bloques, así que están al día apenas se confirma un cambio.
- **Las vistas son consultas a la base** ([ADR 025](docs/architecture/adr/025-views-as-reducer-queries.md)). Una tabla, un tablero o un calendario es una consulta que PostgreSQL responde con un cursor por clave, así que una colección grande se pagina en vez de cortarse.
- **Avisos de cambios en vivo por colección** ([ADR 026](docs/architecture/adr/026-collection-change-notices.md)). Cuando alguien mueve una tarjeta, todos los que miran esa colección lo ven sin recargar, después de que el servidor comprueba que pueden leerla.
- **El árbol de páginas se carga a pedido** ([ADR 030](docs/architecture/adr/030-page-tree-on-demand.md)). En un espacio de 12.000 páginas, abrir una página descargaba un documento de 40 MB con el espacio entero. Ahora trae solo la rama que se ve.
- **Las sesiones se pueden revocar** ([ADR 018](docs/architecture/adr/018-revoke-sessions-with-a-token-version.md)). Cerrar sesión o cambiar la contraseña termina todas las sesiones abiertas, con un número de versión en la cuenta en vez de una lista de tokens.
- **Cada ejecución de las pruebas de integración tiene su propia base** ([ADR 011](docs/architecture/adr/011-isolate-integration-tests-by-database.md)), así que las pruebas corren contra un PostgreSQL real sin pisarse.

Las convenciones se hacen cumplir, no solo se escriben. Reglas propias de ESLint, plugins de GritQL y dependency-cruiser revisan los límites entre módulos y la organización de archivos. Las pruebas de propiedades prueban miles de entradas contra las reglas que siempre deben cumplirse, y los modelos TLA+ y Lean de `formal/` revisan las partes donde el orden de los eventos puede perder datos o donde una regla de permisos debe valer para toda entrada. El CI corre formato, lint, tipos, las pruebas, los modelos formales y un escaneo de gitleaks sobre todo el historial, con las acciones fijadas por SHA y las imágenes por digest.

## Estructura

| Workspace | Qué es | Puerto |
|---|---|---|
| `apps/backend` | API NestJS 12 sobre su adaptador Node y Bun, el servidor MCP y el canal en vivo del editor | 3000 |
| `apps/portal` | Next.js 16 (App Router), React 19 y Tailwind 4 | 3010 |
| `packages/db` | Contrato de Prisma ORM 8, migraciones y seed para PostgreSQL 18 | — |
| `packages/shared` | Tipos, esquemas y lógica compartida entre backend y portal | — |
| `packages/design` | Tokens de diseño en modo claro y oscuro | — |
| `packages/eslint-rules` | Reglas de ESLint que hacen cumplir la arquitectura del repo | — |
| `packages/rules-cli` | CLI del registro de reglas de negocio en `docs/business-rules/` | — |

## Desarrollo local

Requiere Bun 1.5 y Docker o Podman para PostgreSQL. `bun run formal:check` además necesita Java 11 o superior y
[elan](https://github.com/leanprover/elan) (ver `formal/README.md`).

```bash
bun install
cp .env.example .env
docker compose up -d postgres
cd packages/db && bun run db:migrate:deploy && bun run db:seed && cd ../..
bun run dev
```

`bun run dev` levanta el backend y el portal; no hace falta ningún otro proceso.

El seed crea tres usuarios, `admin@example.com`, `worker@example.com` y `client@example.com`, con la contraseña definida en `packages/db/prisma/seed/users.seed.ts`.

## Comandos

```bash
bun run dev          # backend y portal en modo watch
bun run check        # formato, lint y tipos de todo el monorepo, unos 10 segundos (bun check y bun lint)
bun run test:ramless  # pruebas de todos los workspaces, de a uno, para máquinas con poca memoria
                     # o por workspace: `bun run test` en apps/backend o apps/portal, `bun test` en packages/shared
bun run formal:check # modelos TLA+ y Lean de las partes riesgosas (formal/)
bun run rules:query  # consultar las reglas de negocio
```

Las pruebas de integración del backend corren cerca de un tercio más rápido contra un PostgreSQL desechable que no
espera a escribir en disco:

```bash
eval "$(bash docker/db/start-test-database.sh)"   # imprime TEST_DATABASE_URL y TEST_DATABASE_ADMIN_URL
cd apps/backend && bun run test
```

## Con Docker

`docker-compose.yml` levanta PostgreSQL, las migraciones (una vez), el backend y el portal.

No hay registro abierto. En una instalación nueva, el primer administrador se crea una sola vez desde el servidor, y después los administradores crean las cuentas desde «Usuarios»:

```bash
read -rs CLAVE && printf '%s' "$CLAVE" | docker compose exec -T backend \
  bun run admin:create --email tu@example.com --name "Tu Nombre"; unset CLAVE
```

## Documentación

- `AGENTS.md`, en la raíz y en cada app: las convenciones de ingeniería, para personas y agentes.
- `docs/architecture/adr/`: las decisiones de arquitectura y por qué se tomaron.
- `docs/business-rules/`: las reglas de negocio, versionadas y consultables con `bun run rules:query`.
- `docs/scope/`: el alcance actual y lo que queda fuera.
