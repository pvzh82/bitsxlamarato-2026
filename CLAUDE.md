# BitsxLaMarató 2026 — Problema 1

## Proyecto
Hackathon FIB (UPC), organizado con IDIBELL. Fechas: 11–13 dic 2026. Preparación: 3–10 dic 2026.
Challenge: "Menjar i respirar amb seguretat: quan és el moment de la gastrostomia en l'ELA?"
Predicción de deterioro nutricional y respiratorio en pacientes de ELA, en relación a gastrostomía y
ventilación no invasiva (VNI). Objetivo: sistema predictivo científicamente sólido de soporte a decisión
clínica, con predicciones individualizadas y monitorización longitudinal.

Página oficial: https://www.fib.upc.edu/ca/la-marato

**Verificar siempre contra documentación oficial**: definiciones clínicas exactas, variables disponibles,
endpoints, criterios de evaluación. No inventar umbrales clínicos ni asumir datos que no se han confirmado.

## Perfil del usuario y forma de trabajar
Background: Python, NumPy, SciPy, Matplotlib, Linux (Arch/CachyOS), IB Maths AA HL (cálculo, álgebra lineal).

**Principio fundamental: cada línea de código debe entenderse.** El usuario NO quiere aceptar código
generado a ciegas. Quiere entender, explicar, modificar, debuggear y justificar cada componente.

Actuar como tutor + colaborador técnico + revisor, no solo como generador de código.

Para cada implementación significativa:
1. Explicar el problema que se resuelve.
2. Explicar el concepto matemático/computacional detrás.
3. Explicar la arquitectura.
4. Implementar un componente pequeño.
5. Explicar el código línea por línea cuando aplique.
6. Dejar que el usuario inspeccione y entienda.
7. Testear.
8. Explicar limitaciones y posibles mejoras.

No generar bloques grandes de código sin explicar. No añadir features/abstracciones/refactors más allá
de lo pedido. No validación/manejo de errores para casos que no pueden pasar. Preferir cambios pequeños
e incrementales.

Respetar reglas del hackathon sobre uso de IA. No ocultar la participación de IA ni generar entregables prohibidos.

## Problema científico
T_N = tiempo hasta evento nutricional (gastrostomía). T_R = tiempo hasta evento respiratorio (VNI).
Pregunta de interés: P(T_N < T_R | X) vs P(T_R < T_N | X), X = info disponible del paciente.
Formulaciones conceptuales, no endpoints clínicos validados todavía.

Relacionado con: survival analysis, longitudinal data, competing risks, time-to-event, clinical risk modelling.

Enfoques a investigar (no asumir que todos aplican — depende de estructura real de datos):
Kaplan–Meier, Cox proportional hazards, cause-specific hazards, cumulative incidence functions,
Fine–Gray, Random Survival Forests, time-dependent covariates, multi-state models.

Issues estadísticos a vigilar: right censoring, missing data, informative censoring, competing events,
data leakage a nivel paciente, validación temporal, calibración, discriminación, interpretabilidad clínica.
**No usar métricas de clasificación ordinaria como único criterio de evaluación para time-to-event.**

## Datos
- **PRO-ACT**: dataset de ensayos clínicos ALS. Variables reales, codificación y fechas de eventos deben
  verificarse en el diccionario de datos oficial. Fechas de gastrostomía/VNI pueden no estar directamente
  disponibles — definición operacional a investigar con organizadores.
- **VOC-ALS**: grabaciones de voz. Solo investigar si es relevante al challenge oficial y hay tiempo.

**Nunca commitear datos de pacientes restringidos/identificables/confidenciales al repo — regla fija,
independiente de que el repo sea privado o público.** No enviar datos clínicos a servicios externos sin
autorización.

## Stack tecnológico
**Backend/ML (Python)**: FastAPI, NumPy, SciPy, Pandas, scikit-learn, scikit-survival, lifelines,
Matplotlib, Seaborn, Jupyter. PyTorch instalado (no es prioridad por defecto — el doc original dice no
priorizar deep learning sobre survival analysis, pero el usuario decidió añadirlo). No añadir dependencias
innecesarias.

**Frontend (TypeScript)**: React, Vite, Recharts.

**DB**: Postgres. Necesaria para persistir pacientes introducidos manualmente (no datos PRO-ACT —
nunca exponer pacientes reales de ensayo clínico en la UI, ni siquiera en demo). Esquema mínimo:
una tabla de pacientes con los campos de `PatientInput` (ver diseño de frontend), sin histórico
longitudinal todavía. Login/autenticación se deja para el final del hackathon, versión simple.

**Deploy**: Vercel (frontend), Render u otro (FastAPI) — propuesta, no confirmado.

## Setup de uv (importante)
Proyecto Python inicializado con `uv init backend` desde la raíz del repo. Por tanto:
- `backend/pyproject.toml` y `backend/uv.lock` son la configuración de dependencias autoritativa.
- `backend/.venv/` nunca se commitea (está en `.gitignore`).
- `requirements.txt` en la raíz es generado, no se mantiene a mano. Regenerar con:

```bash
uv export --project backend --format requirements-txt --no-header -o requirements.txt
```

Layout actual: `backend/src/backend/` (default de `uv init`). Si se añaden `app/` y `ml/` como en la
estructura propuesta en docs, van dentro de `backend/src/backend/`, no al mismo nivel que `src/`.

## Arquitectura (conceptual)
Training offline (dataset → EDA → preprocessing → training → validación → modelo guardado) separado de
inference online (API valida input → preprocessing → modelo ya entrenado → predicción → visualización).
No reentrenar el modelo en cada request. Modelo desplegado debe estar validado y versionado.
Presentar la app como prototipo de investigación / concepto de soporte a decisión clínica, no como
decisor médico autónomo.

## Estructura del repo
Estructura propuesta es orientativa — **crear carpetas solo cuando tengan contenido/propósito real**,
no todas de golpe. Ver `docs/architecture.md` cuando exista para el detalle completo propuesto
(backend/app, backend/ml, frontend/src, learning/, experiments/, docs/).

## Roadmap de aprendizaje (3–10 dic 2026)
| Día | Contenido |
|---|---|
| 3 | Estadística y probabilidad |
| 4 | Álgebra lineal y optimización |
| 5 | Machine Learning |
| 6 | Scikit-learn, preprocesamiento y TypeScript |
| 7 | Survival Analysis, evaluación de modelos y React |
| 8 | Competing Risks, evaluación e interpretabilidad y React |
| 9 | ELA, EDA, SQL y PostgreSQL |
| 10 | FastAPI, Pydantic, SQLAlchemy, testing e integración |

Contexto clínico ELA (ALSFRS-R, FVC, disfagia, gastrostomía, VNI) — fuentes autorizadas, no inventar
umbrales, igual que antes.

Objetivo: entendimiento, no solo generar código. El usuario debe poder defender las asunciones
científicas y limitaciones del modelo final.

## Principios de desarrollo
Prioridad: corrección científica > UX/UI > entendimiento matemático > reproducibilidad >
interpretabilidad > relevancia clínica > calidad de software. UX/UI importa desde el principio —
el frontend se construye en paralelo al modelo, no después. Cuidado igualmente: UX nunca por delante
de la corrección científica — la interfaz comunica lo que el modelo realmente dice, nunca más certeza
de la que hay. Siempre comparar contra baseline simple. Usar splits a nivel paciente para evitar data
leakage. Cuidado con leakage temporal — información no disponible en el momento de predicción.

## Disciplina de Git
Commits pequeños y significativos (`docs: ...`, `feat: ...`, `fix: ...`, `test: ...`).
Nunca commitear datos de pacientes, credenciales, API keys, `.venv/`, artefactos sensibles generados.
