# Cheatsheet — scikit-survival (sksurv)

Survival analysis con API estilo scikit-learn (compatible con `Pipeline`, `GridSearchCV`,
`cross_validate`). Úsala principalmente para Random Survival Forest — para Cox/CIF interpretable,
preferir `lifelines` (ver esa cheatsheet).

## 1. Estructura de datos — `Surv`

```python
from sksurv.util import Surv

y = Surv.from_arrays(event=df["event_observed"].astype(bool), time=df["event_time"])
```
A diferencia de `lifelines` (dos columnas sueltas), `sksurv` empaqueta evento+tiempo en un
**array estructurado** de NumPy — es lo que todos los modelos/métricas de esta librería esperan
como `y`. `event` debe ser booleano (`True`/`False`), no `0`/`1` directo (conviértelo con
`.astype(bool)` si hace falta).

## 2. Kaplan-Meier (funcional, no clase)

```python
from sksurv.nonparametric import kaplan_meier_estimator

tiempo, superviviencia = kaplan_meier_estimator(df["event_observed"].astype(bool), df["event_time"])
```
Devuelve dos arrays (tiempo, $S(t)$) directo, no un objeto con métodos como `lifelines` — para
graficar, `plt.step(tiempo, supervivencia)`.

## 3. `CoxPHSurvivalAnalysis`

```python
from sksurv.linear_model import CoxPHSurvivalAnalysis

modelo = CoxPHSurvivalAnalysis()
modelo.fit(X_train, y_train)   # y_train = Surv.from_arrays(...)

modelo.predict(X_test)                    # risk score (no es tiempo ni probabilidad directa)
modelo.predict_survival_function(X_test)  # funciones S(t) por paciente
modelo.coef_                               # coeficientes β (menos detallado que cph.print_summary() de lifelines)
```
Misma matemática que `CoxPHFitter` de `lifelines`, pero API `.fit(X, y)` estilo sklearn — encaja
directo en `Pipeline`/`GridSearchCV` si hiciera falta.

## 4. `RandomSurvivalForest`

```python
from sksurv.ensemble import RandomSurvivalForest

rsf = RandomSurvivalForest(n_estimators=100, max_depth=5, random_state=0)
rsf.fit(X_train, y_train)

rsf.predict(X_test)                       # risk score
rsf.predict_survival_function(X_test)     # S(t) por paciente, no asume proporcionalidad de hazards
```
Alternativa flexible a Cox — no asume proporcionalidad de hazards, útil para comparar/verificar
si esa asunción se sostiene en tus datos (si RSF rinde mucho mejor que Cox, la asunción
probablemente falla).

## 5. `GradientBoostingSurvivalAnalysis`

```python
from sksurv.ensemble import GradientBoostingSurvivalAnalysis

gbs = GradientBoostingSurvivalAnalysis(n_estimators=100, max_depth=3)
gbs.fit(X_train, y_train)
```
Boosting en vez de bagging (random forest) — más potencial de rendimiento, más riesgo de
overfitting sin tuning cuidadoso. No prioritario salvo que RSF/Cox se queden cortos.

## 6. Métricas (`sksurv.metrics`)

### Concordance index
```python
from sksurv.metrics import concordance_index_censored, concordance_index_ipcw

c_index, *_ = concordance_index_censored(y_test["event"], y_test["time"], modelo.predict(X_test))
```
`concordance_index_censored`: versión básica. `concordance_index_ipcw`: corrige sesgo cuando la
distribución de censura cambia entre train/test (más robusto, preferible si los datos lo
permiten).

### Brier score (dependiente del tiempo)
```python
from sksurv.metrics import brier_score, integrated_brier_score

tiempos, puntuaciones = brier_score(y_train, y_test, estimador_supervivencia, tiempos_evaluar)
ibs = integrated_brier_score(y_train, y_test, estimador_supervivencia, tiempos_evaluar)
```
Mide calibración (no solo discriminación como el C-index) — qué tan bien calibradas están las
probabilidades predichas, no solo si ordena bien a los pacientes.

### AUC dependiente del tiempo
```python
from sksurv.metrics import cumulative_dynamic_auc

auc, auc_medio = cumulative_dynamic_auc(y_train, y_test, riesgo_predicho, tiempos_evaluar)
```

## 7. Competing risks — estado sin confirmar

**No tengo confirmado** si `scikit-survival` soporta bien cause-specific hazards/CIF/Fine-Gray de
forma nativa, a diferencia de `lifelines` (que sí tiene `AalenJohansenFitter` confirmado). Antes
de intentar competing risks aquí, verificar documentación oficial actualizada — si no está bien
soportado, usar `lifelines` para esa parte específica del proyecto.
