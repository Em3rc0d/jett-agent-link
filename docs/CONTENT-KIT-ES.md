# Jett Agent Link — Content & Distribution Kit

Este documento define cómo comunicar Jett Agent Link públicamente sin exagerar autonomía ni reducir el proyecto a “cuatro IAs hicieron una web”.

---

## Tesis principal

**No construimos cuatro agentes porque cuatro sean automáticamente mejores que uno.**

Construimos un workflow donde modelos distintos pueden actuar como participantes especializados dentro de un proceso de desarrollo gobernado.

La innovación está en combinar:

- orquestación multiagente;
- acceso a herramientas mediante MCP;
- roles y autoridades separadas;
- artifacts persistentes;
- validación determinística;
- revisión independiente;
- ciclos BLOCKED → remediation → re-review;
- gobernanza humana.

La landing construida es la evidencia visual del experimento, no el producto principal.

---

## Pitch de una frase

> Jett Agent Link convierte varias herramientas de IA en un workflow de ingeniería gobernado, donde cada agente tiene un rol, permisos, entregables y autoridad de revisión explícitos.

---

## Pitch de 15 segundos

> En vez de usar ChatGPT, Codex y Claude como chats separados, los conecté dentro de un mismo flujo de desarrollo. ChatGPT actúa como Architect, Codex implementa, Claude Code desarrolla frontend y otro Claude independiente revisa. MCP y Desktop Commander permiten que el Architect los coordine desde el chat web sin que yo copie mensajes manualmente.

---

## Pitch de 30 segundos

> Estoy desarrollando Jett Agent Link, una arquitectura para coordinar agentes de IA como un equipo de software gobernado. Desde ChatGPT, usando MCP y Desktop Commander, puedo operar un workspace local y delegar trabajo a Codex y Claude Code. Cada agente tiene una responsabilidad distinta y el Reviewer puede bloquear el resultado aunque los tests pasen. El objetivo no es eliminar al desarrollador, sino aumentar cuánto trabajo puede dirigir una persona manteniendo trazabilidad, permisos, validación y control humano.

---

## Pitch de 60 segundos

> La mayoría de workflows con IA dependen de un único agente que recibe una tarea, implementa y luego prácticamente se autoevalúa. Yo quería probar otra arquitectura. En Jett Agent Link separé cuatro roles: ChatGPT como Architect, Codex como Technical Implementer, Claude Code como Frontend Implementer y una sesión independiente de Claude como Reviewer. ChatGPT se conecta al computador mediante MCP y Desktop Commander, invoca los agentes locales, recupera sus entregables y gobierna los gates. En el experimento, los tests llegaron a estar en verde y aun así el Reviewer bloqueó la entrega porque encontró defectos visuales reales. Solo después de remediar, revalidar y revisar nuevamente el Architect dio FINAL PASS. La idea no es “más agentes = mejor”, sino construir sistemas de IA con responsabilidades, permisos, evidencia y autoridad explícita.

---

## Post principal de LinkedIn

### Hook

**Hice que ChatGPT, Codex y Claude trabajaran como un pequeño equipo de ingeniería desde un único chat web.**

Pero lo interesante no fue que “4 IAs hicieron una página”.

Fue que una de ellas tuvo autoridad para decir:

**BLOCKED.**

### Desarrollo

El experimento nació de una pregunta:

**¿Qué pasa si dejamos de tratar a los modelos como asistentes aislados y empezamos a diseñar un workflow donde tengan responsabilidades, límites y mecanismos de revisión entre ellos?**

Construí un flujo con cuatro roles:

**ChatGPT — Architect**  
Define requisitos, contratos, alcance, decisiones de arquitectura y aceptación final.

**Codex — Technical Implementer**  
Produce implementación técnica, validadores y evidencia determinística.

**Claude Code — Frontend Implementer**  
Construye y corrige la interfaz dentro del alcance autorizado.

**Claude — Independent Reviewer**  
No implementa. Audita. Y tiene autoridad para bloquear.

Todo se coordinó desde mi conversación de ChatGPT.

Por debajo, ChatGPT se conectó a mi PC mediante **MCP + Desktop Commander**, trabajó sobre un workspace autorizado, invocó Codex y Claude Code, leyó sus respuestas y continuó cada handoff sin que yo tuviera que copiar mensajes manualmente entre herramientas.

El punto más interesante llegó cuando los validators estaban pasando.

El Reviewer igualmente respondió:

**BLOCKED.**

Había problemas que los checks determinísticos no estaban cubriendo.

Se corrigió únicamente lo autorizado, se ejecutaron nuevamente los gates y se volvió a revisar.

Ese ciclo se repitió hasta alcanzar:

**FINAL PASS.**

La idea que quiero explorar con Jett Agent Link no es sustituir desarrolladores con un swarm de agentes.

Es otra:

**¿Cuánto trabajo podemos delegar a sistemas de IA si diseñamos explícitamente quién puede hacer qué, qué evidencia debe producir, quién puede rechazarlo y bajo qué condiciones el workflow puede avanzar?**

La web generada es solo el artefacto visible.

Lo importante es la arquitectura detrás:

**Agent orchestration + MCP + role separation + deterministic gates + independent review + human governance.**

Y recién estamos empezando.

---

## Post técnico de seguimiento

### Título

**Por qué “los tests pasan” no significó PASS en mi workflow multiagente**

### Estructura

1. Explicar el validator determinístico.
2. Mostrar que el gate técnico pasó.
3. Mostrar que Reviewer encontró un defecto fuera de cobertura.
4. Explicar la diferencia entre:
   - deterministic evidence;
   - model-based review;
   - Architect acceptance.
5. Explicar por qué ninguno debe ser la única autoridad.
6. Mostrar el ciclo BLOCKED → remediation → revalidation → re-review.
7. Cerrar con diseño fail-closed.

### Mensaje central

> Un LLM Reviewer no sustituye los tests, y los tests no sustituyen una revisión semántica. El sistema gana valor cuando ambas formas de evidencia tienen funciones distintas.

---

## Video corto — 45 a 60 segundos

### Escena 1 — Hook

Visual: ChatGPT web + diagrama de cuatro roles.

Voz:

> “Esto empezó con una pregunta: ¿puedo dirigir ChatGPT, Codex y Claude como un equipo de desarrollo desde un único chat?”

### Escena 2 — Arquitectura

Visual:

~~~text
ChatGPT Architect
      ↓
MCP / Desktop Commander
      ↓
Codex + Claude Code + Claude Reviewer
~~~

Voz:

> “ChatGPT funciona como Architect y, mediante MCP y Desktop Commander, opera mi workspace local y coordina los agentes.”

### Escena 3 — Roles

Voz:

> “Codex se encarga de la implementación técnica, Claude Code del frontend y otra sesión independiente de Claude funciona como Reviewer.”

### Escena 4 — BLOCKED

Visual: tests PASS + REVIEW BLOCKED.

Voz:

> “Y esto fue lo interesante: los tests podían pasar y el Reviewer igual bloquear la entrega si encontraba un problema real.”

### Escena 5 — Resultado

Visual: landing final.

Voz:

> “Después de corregir, revalidar y revisar nuevamente, el Architect dio FINAL PASS. La web es el resultado visible; el experimento real es el sistema de coordinación.”

### Escena 6 — Cierre

> “No se trata de poner más IAs. Se trata de diseñar cómo colaboran, qué pueden hacer y quién tiene autoridad para decir no.”

---

## Artículo largo — estructura

### Título

**Designing a Governed Multi-Agent Software Delivery Workflow with ChatGPT, Codex, Claude and MCP**

### Secciones

1. The problem with one-agent-does-everything.
2. Why role separation matters.
3. Architecture of Jett Agent Link.
4. MCP as the tool integration layer.
5. Desktop Commander as authorized local bridge.
6. The four roles.
7. Artifact-driven handoffs.
8. Deterministic gates.
9. Independent Reviewer authority.
10. The first BLOCKED cycle.
11. Why green tests were insufficient.
12. Fail-closed behavior.
13. Hosted vs autonomous orchestration.
14. Human governance.
15. Limits and non-claims.
16. R2: moving orchestration into a deterministic runtime.
17. What should be tested next.

---

## Preguntas difíciles y respuestas

### ¿Para qué sirve realmente?

Sirve para workflows donde una persona quiere delegar trabajo a varios sistemas de IA sin perder separación de responsabilidades, trazabilidad y mecanismos explícitos de aceptación.

### ¿Por qué no usar simplemente Claude Code o Codex?

Para tareas pequeñas, probablemente debería hacerse exactamente eso.

La arquitectura multiagente cobra sentido cuando existen roles realmente distintos, revisiones independientes, varias herramientas, ciclos largos o requisitos de auditoría.

### ¿Más agentes significa mejor calidad?

No.

Más agentes también significan más latencia, coste y complejidad. Solo tienen sentido cuando la separación de responsabilidades agrega valor verificable.

### ¿Esto es un swarm autónomo?

No en el flujo actual.

La prueba ejecutada es un workflow multiagente **hosted/orquestado**, donde ChatGPT actúa como Architect externo y el humano mantiene la autoridad última.

R2 está diseñado para mover cada vez más coordinación al runtime de forma explícita y determinística.

### ¿MCP es lo que hace que los agentes hablen?

MCP proporciona la interfaz de herramientas.

En nuestra implementación, ChatGPT utiliza Desktop Commander mediante MCP para acceder al workspace autorizado e invocar las herramientas locales.

La lógica de colaboración no viene automáticamente con MCP: la definen nuestros roles, protocolos, estados y gates.

### ¿No es simplemente ejecutar CLIs?

Ejecutar una CLI es solo una acción.

La arquitectura determina:

- qué rol puede ejecutarla;
- cuándo;
- con qué entradas;
- con qué permisos;
- qué archivos puede modificar;
- qué resultado debe producir;
- qué evidencia se registra;
- quién puede aceptar o rechazar ese resultado;
- qué transición está permitida después.

### ¿Esto reemplaza a un equipo de software?

No es el claim.

El objetivo es aumentar la capacidad de una persona o equipo para dirigir ejecución asistida por IA manteniendo gobernanza.

### ¿Cómo sabes que no se están autoaprobando?

El Reviewer es una sesión separada del Frontend y tiene una autoridad diferente.

Además, se combinan verificaciones determinísticas con revisión semántica. En R2, la intención es que el runtime —no los agentes— sea quien controle las transiciones de estado.

### ¿Qué pasa si los agentes entran en loop?

Los ciclos deben estar explícitamente permitidos y acotados.

R2 I0 ya implementa límites determinísticos para ciclos BLOCKED y rechaza ciclos no autorizados en la compilación del escenario.

### ¿Qué pasa si dos agentes escriben al mismo tiempo?

R2 I0 introduce un modelo single-writer y locking de run. La ejecución paralela intra-run está fuera del alcance actual.

### ¿Esto ya está listo para producción?

No.

Tenemos una prueba reproducible y un core determinístico I0 aceptado. Provider adapters reales, recovery completo y operación production-grade siguen siendo trabajo futuro.

---

## Frases que sí podemos usar

- “Governed multi-agent workflow.”
- “Reproducible four-agent proof.”
- “MCP-enabled local tool orchestration.”
- “Independent Reviewer gate.”
- “Deterministic + semantic validation.”
- “Fail-closed design.”
- “Human-governed acceptance.”
- “Role and artifact ownership.”
- “Hosted multi-agent orchestration.”
- “27/27 R2 I0 tests PASS.”

---

## Frases que debemos evitar por ahora

- “Fully autonomous software company.”
- “Replaces developers.”
- “Zero-human development.”
- “Production-ready enterprise platform.”
- “Agents communicate magically/directly.”
- “MCP guarantees security.”
- “Four agents are always better than one.”
- “The first system of its kind.”
- “AI validates AI so it is safe.”
- “100% reliable.”

---

## Demo narrativa

Cuando enseñemos la landing:

> “Esta web no es el producto. Es el artifact que usamos para comprobar si el workflow podía coordinar implementación, validación, review, bloqueo y remediation sin que yo copiara manualmente mensajes entre agentes.”

Después mostrar:

1. ChatGPT Architect.
2. Desktop Commander / MCP.
3. Codex.
4. Claude Code Frontend.
5. Claude Reviewer.
6. BLOCKED.
7. FIX.
8. PASS.
9. Resultado web.

---

## Mensaje para cliente no técnico

> Imagínalo como un pequeño equipo digital. Un agente planifica, otro construye, otro se especializa en la interfaz y otro revisa. La diferencia es que no trabajan sin control: cada uno tiene responsabilidades definidas y el sistema exige evidencia antes de avanzar. Para una empresa, la idea es poder automatizar más trabajo sin convertir la automatización en una caja negra sin responsables ni controles.

---

## Mensaje para CTO / ingeniería

> Jett Agent Link explora un control plane para software-delivery agents. El objetivo es desacoplar roles semánticos de providers, modelar escenarios como state machines, restringir tool/file authority, registrar artifacts y evidence, aplicar deterministic gates y mantener independent reviewer authority. R1 prueba el workflow hosted; R2 está migrando esa orquestación a un runtime determinístico y fail-closed.

---

## Call to action recomendado

Para LinkedIn:

> Estoy buscando feedback de personas que estén trabajando con agentes, MCPs, AI-assisted development o developer tooling: ¿qué parte de este workflow someterían primero a una prueba adversarial?

Para GitHub:

> If you work on agent orchestration, MCP tooling or AI-assisted software delivery, reproduce the clean-room workflow and open an issue with the result.

---

## Orden de distribución

1. LinkedIn — historia del experimento.
2. Video corto — mostrar el flujo visualmente.
3. GitHub — README orientado a valor + reproducción.
4. Post técnico — por qué tests PASS no implicaron acceptance.
5. Artículo largo — arquitectura y aprendizajes.
6. Reproducción externa — buscar evidencia de terceros.

La siguiente gran evidencia no debería ser “otro demo”.

Debería ser **otra persona, en otra máquina, reproduciendo el workflow sin ayuda del entorno original**.
