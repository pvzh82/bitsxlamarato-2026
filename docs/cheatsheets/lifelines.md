# Cheatsheet — lifelines

Librería de survival analysis orientada a interpretabilidad/estadística. Núcleo del modelo del
proyecto (Cox + competing risks). De lo más usado a lo menos.

## 1. `KaplanMeierFitter` — supervivencia no paramétrica

```python
from lifelines import KaplanMeierFitter

kmf = KaplanMeierFitter()
kmf.fit(durations=df["event_time"], event_observed=df["event_observed"])

kmf.survival_function_        # tabla S(t) en cada tiempo de evento
kmf.median_survival_time_      # tiempo donde S(t)=0.5
kmf.confidence_interval_        # banda de confianza, calculada sola

kmf.plot_survival_function()
```
- `durations`: tiempo observado por fila (evento o censura, lo que sea menor).
- `event_observed`: 1 si evento real, 0 si censurado.

**Comparar grupos**: ajusta un `KaplanMeierFitter` distinto por subgrupo (ej. `site_onset ==
"bulbar"` vs `"spinal"`), compara curvas en el mismo gráfico.

## 2. `CoxPHFitter` — regresión de supervivencia

```python
from lifelines import CoxPHFitter

cph = CoxPHFitter()
cph.fit(df, duration_col="event_time", event_col="event_observed", show_progress=True)

cph.print_summary()             # coeficientes, hazard ratios, p-values
cph.concordance_index_          # C-index del modelo ajustado
cph.predict_survival_function(X_nuevo)   # S(t) para paciente(s) nuevo(s)
cph.predict_partial_hazard(X_nuevo)      # e^(β^T X), sin la parte h0(t)
```
- `df` debe tener **todas** las covariables como columnas numéricas (categóricas ya codificadas,
  ej. con `pd.get_dummies(..., drop_first=True)`) + las columnas de duración/evento.
- `show_progress=True`: imprime iteraciones de convergencia (Newton-Raphson por dentro).
- Columnas del summary: `coef` ($\beta$), `exp(coef)` (hazard ratio $e^\beta$), `p` (significancia).

### Verificar asunción de proporcionalidad de hazards
```python
cph.check_assumptions(df, show_plots=True)
```
Diagnóstico de si la asunción de Cox (efecto constante en el tiempo) se sostiene — si falla,
considera estratificar por esa variable o usar un modelo más flexible (Random Survival Forest).

## 3. `AalenJohansenFitter` — Cumulative Incidence Function (competing risks)

```python
from lifelines import AalenJohansenFitter

ajf = AalenJohansenFitter()
ajf.fit(durations=df["event_time"], event_observed=df["event_type"], event_of_interest=1)

ajf.cumulative_density_   # CIF correcta (no confundir con 1 - KM, que sobreestima)
ajf.plot()
```
- `event_observed`: columna con **códigos** — `0` = censurado, `1`/`2`/... = tipos de evento
  distintos (no binario como en `KaplanMeierFitter`).
- `event_of_interest`: qué código calcular la CIF específica.
- **Nunca** calcules `1 - KaplanMeierFitter(...)` tratando el evento competidor como censura y
  presentes eso como la CIF real — sobreestima sistemáticamente (visto en código, no solo teoría).

## 4. `NelsonAalenFitter` — hazard acumulado

```python
from lifelines import NelsonAalenFitter

naf = NelsonAalenFitter()
naf.fit(durations=df["event_time"], event_observed=df["event_observed"])
naf.cumulative_hazard_   # H(t), relacionado con S(t) = e^(-H(t))
```
Menos usado directo que KM/Cox, mencionado por completitud — estimador no paramétrico de
$H(t) = -\ln S(t)$.

## 5. Modelos paramétricos (si hiciera falta forma concreta)

```python
from lifelines import WeibullFitter, ExponentialFitter

wf = WeibullFitter()
wf.fit(durations, event_observed)
```
Asumen distribución concreta para $T$ (exponencial = hazard constante, Weibull = hazard
monótono creciente/decreciente) — usar solo si hay razón clínica/estadística para asumir esa
forma; por defecto, preferir KM/Cox (no paramétricos/semi-paramétricos).

## 6. Utilidades (`lifelines.utils`)

### `concordance_index`
```python
from lifelines.utils import concordance_index
concordance_index(df["event_time"], -cph.predict_partial_hazard(df), df["event_observed"])
```
C-index calculado a mano si hace falta fuera del `.fit()` (ej. en un test set separado tras
entrenar con train).

### `datetimes_to_durations`
```python
from lifelines.utils import datetimes_to_durations
durations, event_observed = datetimes_to_durations(fecha_inicio, fecha_evento_o_censura)
```
Convierte fechas de calendario reales a duración numérica — lo que haría falta con PRO-ACT real,
si las fechas vienen como `datetime` en vez de "meses desde diagnóstico" ya calculado (recuerda,
en el dataset sintético nos saltamos este paso generando la duración directa).

## 7. Patrón típico completo (Cox + CIF para competing risks)

```python
# 1. Cause-specific Cox (hazard ratios interpretables por evento)
cph_N = CoxPHFitter().fit(df_N, duration_col="event_time", event_col="event_observed_N")
cph_R = CoxPHFitter().fit(df_R, duration_col="event_time", event_col="event_observed_R")

# 2. CIF correcta para P(T_N < T_R | X)
ajf_N = AalenJohansenFitter().fit(df["event_time"], df["event_type"], event_of_interest=1)
ajf_R = AalenJohansenFitter().fit(df["event_time"], df["event_type"], event_of_interest=2)
```
