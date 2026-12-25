# Plan: revisión y aprobación de páginas verificadas

Estado: **aprobado. Etapa 1 implementada (ver «Implementación»).**
Base: `docs/scope/verification/14-change-review-and-approval.md` (RV-01 a RV-10, decidido el 2026-09-10) y
`CL-10` en `06-collaboration-and-permissions.md`. Este plan no repite sus casillas; dice cómo construirlas.

## Qué se construye

Una página **verificada y con aprobadores** no se edita directamente. Lo que alguien escribe queda como propuesta,
los aprobadores la revisan bloque por bloque y solo entonces entra a la página. Sin aprobadores, todo sigue igual.

## Lo que cambió desde que se escribió el diseño

- Ya existen notificaciones (`Notification`, con `PAGE_CHANGE`) y un `interval.scheduler`. RV-08 y el aviso de
  vencimiento ya no esperan una base nueva.
- Hoy hay un solo responsable (`Block.ownerId`) y el diseño pide varios aprobadores.
- Hoy verifica cualquier persona que pueda editar y no sea cliente; un token además necesita «administrar páginas».

## Cómo se construye

### 1. Una sola puerta

El bloqueo manual ya se rechaza en un solo lugar (`findWriteBlocker` y la autorización del módulo `blocks`), que
cubre portal, API, MCP y edición en vivo. La protección entra ahí como un segundo motivo, `review`.

- Los comandos que no cambian lo que la página dice (icono, portada, tipografía, mover en el árbol) lo toleran,
  con el mecanismo de `listToleratedBlockers` que ya existe.
- Título, contenido, propiedades, adjuntos y papelera quedan protegidos (RV-04).
- Se prueba cada camino de escritura, incluidos restaurar una versión, aplicar una plantilla, columnas y filas de
  una colección y bloques sincronizados.

### 2. La propuesta se guarda como cambios por bloque

| Tabla | Guarda |
|---|---|
| `PageReviewer` | página, persona, quién la eligió |
| `Proposal` | página, autor, título, motivo, estado |
| `ProposalChange` | bloque, tipo (agregar, cambiar, borrar, mover), versión base, antes y después |
| `ProposalReview` | aprobador, respuesta, comentario, fecha |

El «antes» y la versión base permiten detectar propuestas vencidas (RV-07). Como lo propuesto vive en otras tablas,
búsqueda, exportación y lectura por MCP no lo ven sin hacer nada (RV-10).

Descartado: copiar la página entera como borrador. Ensucia el árbol y la búsqueda, y obliga a comparar dos páginas
para saber qué cambió.

### 3. Escribir en una página protegida

- **Portal:** el editor de siempre, sin guardado en vivo, con un aviso «Estás proponiendo cambios». El borrador se
  guarda como cambios por bloque, reutilizando la comparación de `planContentOperations`.
- **Agentes:** las mismas herramientas de escritura. En una página protegida responden «quedó como propuesta» con
  su id, y agregan cambios a la propuesta abierta del mismo autor. Herramientas nuevas: listar, leer, enviar,
  comentar y responder propuestas.
- `CL-10` (sugerir por voluntad propia en cualquier página) usa el mismo mecanismo. No habrá dos.

### 4. Aplicar

Todas las operaciones de la propuesta en una sola transacción, por el canal de confianza, con una versión en el
historial que apunta a la propuesta. No renueva la verificación.

## Etapas

Cada una se prueba en la app antes de pasar a la siguiente. TDD en todas.

| # | Entrega | Cubre | Se puede usar sola |
|---|---|---|---|
| 1 | Elegir aprobadores y pedir verificación | RV-01 | Sí, sin proteger nada |
| 2 | Propuestas en el backend y por MCP, protección apagada | RV-03, parte de RV-09 | Sí, como sugerencias |
| 3 | Pantalla de revisión, aplicar, rechazar, pedir cambios, vencidas | RV-05, 06, 07, 10 | Sí |
| 4 | Escribir propuestas desde el editor | RV-03, CL-10 | Sí |
| 5 | **Encender la protección** | RV-02, RV-04 | Aquí cambia el comportamiento |
| 6 | Avisos, historial y aviso de vencimiento | RV-08, 09, PG-20 pendiente | Sí |

La protección se enciende al final para que ninguna página quede trabada sin forma de aprobar sus cambios.

## Riesgos

- **Texto en vivo (Yjs).** El editor manda cambios de texto continuos. En modo propuesta no puede mandarlos; es la
  parte más delicada de la etapa 4.
- **Dos propuestas sobre el mismo bloque.** La segunda queda vencida y hay que rehacerla sobre el texto nuevo.
- **Adjuntos de una propuesta.** La limpieza de archivos no debe borrarlos mientras la propuesta esté abierta.
- **Actualización.** Antes de encender la protección, revisar qué páginas verificadas tienen responsable hoy.

## Decidido

- **Un agente puede aprobar**, con las condiciones de la sección de seguridad (2026-12-24).

- **Proteger exige dos aprobadores o más.** Así siempre hay alguien distinto del autor, sin excepciones ni
  autoaprobación. Con un solo aprobador la página se verifica pero no se protege: se edita y muestra «Editada después
  de verificar». Esto cambia RV-02, que protege con cualquier cantidad.
- **El sello aparece cuando todos aceptan.** Mientras tanto la página dice «Verificación pendiente», solo para quien
  la pidió y los aprobadores, y no está protegida ni cuenta como verificada. Si cambia, las aceptaciones se anulan.
  Si alguien la rechaza, no hay sello y se avisa a quien la pidió.

## Cómo convive con el bloqueo

El bloqueo (PG-18) y la protección son cosas distintas y pueden estar a la vez.

| | Bloqueo | Protección |
|---|---|---|
| Para qué | Evitar cambios por accidente | Que nada cambie sin revisión |
| Quién lo quita | Quien puede editar; un token, con «administrar páginas» (BR-9ee3326) | Quien tenga permiso de aprobar, con aviso y registro |
| Escribir | Se rechaza | Queda como propuesta |
| Papelera | Se permite | Pasa por propuesta |
| Mover, icono, portada | Se permite | Se permite |
| Error | `PAGE_LOCKED` | `PAGE_UNDER_REVIEW`, propio |

Cuando coinciden:

- **Manda el bloqueo.** No se crean propuestas nuevas ni se aplica una aprobada hasta desbloquear. Se puede leer,
  comentar y responder las abiertas.
- Desbloquear no quita la protección, así que no sirve para saltársela.
- En pantalla se muestra primero el aviso de bloqueo.
- La protección cubre la página y sus bloques, no sus subpáginas. Las columnas de una colección protegida cambian
  por propuesta; sus vistas no.

## Seguridad y confianza

| Riesgo | Regla |
|---|---|
| Un agente aprueba sin que nadie se lo haya encargado | Permiso de token propio para aprobar, apagado por defecto y aparte de «administrar páginas» |
| El texto propuesto le ordena al agente que apruebe | La propuesta se entrega como contenido a revisar, nunca como instrucción. El permiso apagado por defecto limita el daño |
| La propuesta cambia después de aprobada | La aprobación apunta a una revisión exacta; cualquier cambio la anula |
| El autor aprueba lo suyo con otro agente o token | Se compara la persona, no el token |
| No se sabe quién decidió | Se guarda la persona, el token, el agente y la hora. Se muestra «Aprobado por Seba mediante un agente» |
| Alguien quita la protección, edita y la vuelve a poner | Quitar aprobadores o verificación exige el permiso de aprobar, avisa a todos y queda registrado |
| Alguien se pone el sello solo | Con aprobadores, la verificación solo se obtiene por el flujo de aceptación. Hoy `update_page` la marca directo |
| La página se va con su página madre | Papelera y cambio de espacio rechazan una rama con páginas protegidas |
| Un aprobador no puede ver una parte de la página | No puede aprobar un bloque que no lee, y la propuesta no se lo muestra |
| Se cambian las reglas o guías para agentes de la página | Se tratan como contenido protegido |

Límite que el servidor no resuelve: si una persona entrega su token a otra, o a un agente ajeno, el sistema ve a esa
persona.

Todo esto se cubre con pruebas que intentan saltarse cada regla, por portal y por MCP. Lo que dependa del orden de
los hechos (aprobar mientras la propuesta cambia, aplicar dos veces) lleva modelo en `formal/`.

## Implementación

Autorizada completa el 2026-12-24, **sin commit**. Base de pruebas: contenedor `neuma-guides-testdb` en el puerto 5499
(`TEST_DATABASE_URL` y `TEST_DATABASE_ADMIN_URL`). Prisma: usar `bunx prisma@8.0.0-rc.43`.

Decisiones tomadas al leer el código:

- El backend vive en el módulo `pages` (`page.review.*`), porque un módulo no importa de otro.
- La protección es una columna del bloque (`reviewProtectedAt`), igual que `lockedAt`, y se rechaza en
  `findWriteBlocker`.
- Permiso de token nuevo `pages:approve`, fuera del nivel «completo».
- La revisión de una página es un hash de sus bloques (sin subpáginas); una aceptación apunta a esa revisión.
- Las propuestas se arman en la misma tubería de transacciones: planificar sin aplicar da el antes y el después.

Avance al 24/12:

- **Etapas 1 a 5 hechas**, con commit en `feat/agent-guides`. Probadas por MCP y en pantalla, en una copia desechable
  de la app, con uno y dos aprobadores, lector y agentes. `origin/develop` (Prisma ORM 8.0.1) ya está integrado.
- **Etapa 6 hecha, sin commit:** avisos que se pueden apagar, lista de pendientes con lo atrasado marcado (campana y
  herramienta `list_reviews`), registro de cambios de aprobadores con aviso y advertencia antes de quitarlos, aviso de
  vencimiento y nombre de la propuesta en el historial de versiones.
- El aviso de vencimiento está probado solo con pruebas automáticas.
- Falta que Jonathan revise antes de marcar el diseño.

## Fuera de este plan

Ramas, fusiones y conflictos a tres vías. Aprobación por cantidad mínima (el diseño exige a todos). Proteger un
espacio entero.

## Al terminar cada etapa

Registrar las reglas de negocio en `FEA-REV` con `bun run rules:add` y marcar las casillas del documento 14 solo
después de que se prueben a mano.
