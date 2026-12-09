# Cheatsheet — scikit-learn

Referencia práctica, de lo más usado a lo menos. Inspirada en estructura tipo MDN: sintaxis +
propósito + ejemplo. API consistente en toda la librería: `.fit(X, y)` ajusta, `.predict(X)`
predice, `.transform(X)` transforma, `.score(X, y)` evalúa.

## 1. División de datos (`sklearn.model_selection`)

### `train_test_split`
```python
from sklearn.model_selection import train_test_split
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=0)
```
División aleatoria train/test. `test_size`: proporción para test. `random_state`: semilla,
reproducibilidad. `stratify=y`: mantiene proporción de clases igual en train y test (útil con
clases desbalanceadas).

### `KFold` / `GroupKFold`
```python
from sklearn.model_selection import KFold, GroupKFold
kf = KFold(n_splits=5, shuffle=True, random_state=0)
for train_idx, val_idx in kf.split(X):
    ...
```
`KFold`: k particiones para cross-validation. `GroupKFold`: igual, pero garantiza que todas las
filas de un mismo grupo (ej. mismo paciente, varias visitas) caigan en el mismo fold — evita
leakage a nivel paciente.

### `cross_val_score` / `cross_validate`
```python
from sklearn.model_selection import cross_validate
resultados = cross_validate(modelo, X, y, cv=5, scoring=["accuracy", "f1"])
```
Ajusta y evalúa el modelo `cv` veces automáticamente. `cross_validate` devuelve varias métricas a
la vez; `cross_val_score` solo una.

### `GridSearchCV`
```python
from sklearn.model_selection import GridSearchCV
param_grid = {"max_depth": [3, 5, 10], "n_estimators": [50, 100]}
grid = GridSearchCV(modelo, param_grid, cv=5, scoring="accuracy", verbose=2)
grid.fit(X_train, y_train)
grid.best_params_   # mejor combinación encontrada
```
Prueba todas las combinaciones de hiperparámetros, con CV interno, se queda con la mejor.
`verbose=2`: imprime progreso en consola.

## 2. Preprocesamiento (`sklearn.preprocessing`, `sklearn.impute`)

### `StandardScaler`
```python
from sklearn.preprocessing import StandardScaler
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)   # solo transform, nunca fit en test
```
Estandariza a media 0, desviación 1: $\frac{x-\mu}{\sigma}$.

### `SimpleImputer`
```python
from sklearn.impute import SimpleImputer
imputer = SimpleImputer(strategy="mean")   # o "median", "most_frequent", "constant"
X_imputed = imputer.fit_transform(X_train)
```
Rellena valores faltantes (`NaN`).

### `OneHotEncoder`
```python
from sklearn.preprocessing import OneHotEncoder
encoder = OneHotEncoder(drop="first", sparse_output=False)
X_encoded = encoder.fit_transform(X_train[["categoria"]])
```
Convierte categóricas en columnas binarias 0/1. `drop="first"`: evita multicolinealidad perfecta
(equivalente a `drop_first=True` de `pd.get_dummies`).

## 3. Pipeline y ColumnTransformer

### `Pipeline`
```python
from sklearn.pipeline import Pipeline
pipeline = Pipeline([
    ("imputer", SimpleImputer(strategy="mean")),
    ("scaler", StandardScaler()),
    ("model", LogisticRegression()),
])
pipeline.fit(X_train, y_train)
pipeline.predict(X_test)
```
Encadena pasos de preprocesado + modelo en un solo objeto. Garantiza que cada paso haga `fit`
solo con train dentro de cross-validation — evita leakage estructuralmente.

### `ColumnTransformer`
```python
from sklearn.compose import ColumnTransformer
preprocesador = ColumnTransformer([
    ("num", StandardScaler(), ["fvc", "peso"]),
    ("cat", OneHotEncoder(drop="first"), ["sexo", "fenotipo"]),
])
```
Aplica transformaciones distintas a columnas distintas — combina con `Pipeline` como paso único.

## 4. Modelos (`sklearn.linear_model`, `sklearn.ensemble`, `sklearn.tree`)

### `LogisticRegression`
```python
from sklearn.linear_model import LogisticRegression
modelo = LogisticRegression()
modelo.fit(X_train, y_train)
modelo.predict(X_test)          # clase (0/1)
modelo.predict_proba(X_test)    # probabilidad por clase
```
Clasificación binaria/multiclase (a pesar del nombre "regression").

### `LinearRegression`
```python
from sklearn.linear_model import LinearRegression
modelo = LinearRegression()
modelo.fit(X_train, y_train)
```
Regresión de variable continua. Sin hiperparámetros propios que ajustar normalmente.

### `Ridge` / `Lasso`
```python
from sklearn.linear_model import Ridge, Lasso
modelo = Ridge(alpha=1.0)   # L2
modelo = Lasso(alpha=1.0)   # L1
```
Regresión lineal con regularización. `alpha`: fuerza de la penalización.

### `RandomForestClassifier` / `RandomForestRegressor`
```python
from sklearn.ensemble import RandomForestClassifier
modelo = RandomForestClassifier(n_estimators=100, max_depth=5, random_state=0)
```
`n_estimators`: número de árboles. `max_depth`: limita profundidad (controla overfitting —
sin límite, cada árbol memoriza su muestra).

### `DecisionTreeClassifier`
```python
from sklearn.tree import DecisionTreeClassifier
modelo = DecisionTreeClassifier(max_depth=3)
```
Un solo árbol — más interpretable que random forest, más propenso a overfitting sin límite de
profundidad.

## 5. Métricas (`sklearn.metrics`)

### Clasificación
```python
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, confusion_matrix

accuracy_score(y_test, y_pred)
precision_score(y_test, y_pred)
recall_score(y_test, y_pred)
f1_score(y_test, y_pred)
roc_auc_score(y_test, y_proba)   # necesita predict_proba, no predict
confusion_matrix(y_test, y_pred)
```

### Regresión
```python
from sklearn.metrics import mean_squared_error, r2_score
mean_squared_error(y_test, y_pred)
r2_score(y_test, y_pred)
```

**Nota para el proyecto**: ninguna de estas métricas sirve para time-to-event con censura —
para eso, `scikit-survival`/`lifelines` (sus propias cheatsheets).
