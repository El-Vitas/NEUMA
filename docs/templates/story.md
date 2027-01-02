# Historia y tareas

Se guarda en un issue de GitHub y las tareas son sus subissues. La llena quien responde por el proyecto, la aprueba
quien usa y las tareas las aprueba el responsable técnico.

```text
Título: H-01 · Ver y aprobar los cambios propuestos
Dueño:
Entrega (milestone):
Como QUIÉN, quiero QUÉ para PARA QUÉ.

Criterios (se aprueban antes de programar)
- [ ] Dado ..., cuando ..., entonces ...
- [ ] Dado ... (caso vacío), cuando ..., entonces ...
- [ ] Dado ... (error o dato inválido), cuando ..., entonces ...
- [ ] Dado ... (sin permiso), cuando ..., entonces ...
- [ ] Dado ... (un agente por MCP), cuando ..., entonces ...
Reglas: BR-101
Fuera de esta historia:
Datos inventados a usar:
Pantalla o maqueta:
Nivel de revisión: A / B / C

Tareas (cada una es un comportamiento completo y un pull request)
- [ ] Ver los cambios propuestos
- [ ] Aprobar un cambio
- [ ] Impedir que se apruebe dos veces
```

## Está completa si

- [ ] Tiene un solo dueño y los casos borde que apliquen: vacío, error y permisos
- [ ] Cada criterio se puede probar
- [ ] Cada tarea es un comportamiento completo de un día o menos

## Para pedirle la tarea a un agente

```text
Lee AGENTS.md.
Toma la tarea #__ de la historia H-01 (issue #__). Reglas: BR-101.
Escribe primero las pruebas de sus criterios y muéstrame que fallan.
Implementa lo mínimo para que pasen. No toques nada fuera de la tarea.
No cambies un criterio ni una prueba ya aprobados. Si parece mal, avisa.
Corre la revisión y las pruebas. Muestra la salida.
No hagas commit ni push sin permiso.
```
