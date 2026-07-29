import json
import os

cells = []

def md(source):
    cells.append({"cell_type": "markdown", "metadata": {}, "source": source})

def code(source):
    cells.append({"cell_type": "code", "execution_count": None, "id": f"cell_{len(cells):03d}", "metadata": {}, "outputs": [], "source": source})

# ============================================================================
# Title
# ============================================================================
md([
    "# SRM-RSK — Pipeline IA Complet\n",
    "## Prédision de Consommation Électrique — Kénitra\n",
    "\n",
    "**Société Régionale Multiservices (SRM)**\n",
    "\n",
    "Pipeline de bout en bout :\n",
    "1. Collecte et validation des données (kenitra.csv)\n",
    "2. Nettoyage et prétraitement\n",
    "3. Feature Engineering (lags, rolling, temporel, externes)\n",
    "4. Analyse Exploratoire (EDA)\n",
    "5. Analyse statistique des séries temporelles (ADF, ACF, PACF)\n",
    "6. Séparation chronologique des données\n",
    "7. Validation avec TimeSeriesSplit\n",
    "8. Entraînement : Linear Regression, XGBoost, LightGBM\n",
    "9. Entraînement : SARIMAX, Exponential Smoothing (série agrégée)\n",
    "10. Optimisation des hyperparamètres (Grid Search)\n",
    "11. Comparaison des performances (MAE, RMSE, R²)\n",
    "12. Sélection automatique du meilleur modèle\n",
    "13. Estimations vs valeurs réelles\n",
    "14. Prévisions futures (12 mois)\n",
    "15. Sauvegarde du modèle retenu\n",
])

# ============================================================================
# 1. Imports
# ============================================================================
md(["---\n", "## 1. Configuration et Imports"])

code([
    "import pandas as pd\n",
    "import numpy as np\n",
    "import matplotlib.pyplot as plt\n",
    "import seaborn as sns\n",
    "import json, re, warnings, logging, joblib\n",
    "from datetime import date, datetime\n",
    "from pathlib import Path\n",
    "\n",
    "from sklearn.linear_model import LinearRegression\n",
    "from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score\n",
    "from sklearn.model_selection import TimeSeriesSplit, GridSearchCV\n",
    "\n",
    "from xgboost import XGBRegressor\n",
    "from lightgbm import LGBMRegressor\n",
    "from statsmodels.tsa.stattools import adfuller, acf, pacf\n",
    "from statsmodels.graphics.tsaplots import plot_acf, plot_pacf\n",
    "from statsmodels.tsa.statespace.sarimax import SARIMAX\n",
    "from statsmodels.tsa.holtwinters import ExponentialSmoothing\n",
    "\n",
    "warnings.filterwarnings('ignore')\n",
    "logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(message)s')\n",
    "sns.set_theme(style='whitegrid')\n",
    "plt.rcParams['figure.figsize'] = (14, 6)\n",
    "plt.rcParams['figure.dpi'] = 100\n",
    "\n",
    "RANDOM_STATE = 42\n",
    "print('Imports OK')"
])

code([
    "BASE_DIR = Path.cwd()\n",
    "CSV_PATH = BASE_DIR / 'backend' / 'data' / 'kenitra.csv'\n",
    "HOLIDAYS_PATH = BASE_DIR / 'backend' / 'data' / 'jour_ferie.json'\n",
    "OUTPUT_DIR = BASE_DIR / 'notebook_output'\n",
    "MODELS_DIR = OUTPUT_DIR / 'models'\n",
    "OUTPUT_DIR.mkdir(exist_ok=True)\n",
    "MODELS_DIR.mkdir(exist_ok=True)\n",
    "print(f'CSV    : {CSV_PATH}')\n",
    "print(f'Output : {OUTPUT_DIR}')"
])

# ============================================================================
# 2. Collecte et Validation
# ============================================================================
md(["---\n", "## 2. Collecte et Validation des Données"])

code([
    "df_raw = pd.read_csv(CSV_PATH, encoding='utf-8', on_bad_lines='skip')\n",
    "print(f'Dimension : {df_raw.shape[0]} lignes × {df_raw.shape[1]} colonnes')\n",
    "print(f'Colonnes  : {list(df_raw.columns)}')\n",
    "print(f'\\nTypes :')\n",
    "print(df_raw.dtypes)\n",
    "print(f'\\nDoublons (id_client + date) : {df_raw.duplicated(subset=[\"id_client\", \"date_releve_precedent\"]).sum()}')\n",
    "print(f'Valeurs manquantes :')\n",
    "print(df_raw.isna().sum()[df_raw.isna().sum() > 0])\n",
    "df_raw.head(3)"
])

# ============================================================================
# 3. Nettoyage
# ============================================================================
md(["---\n", "## 3. Nettoyage et Prétraitement"])

code([
    "VALID_TARIFF = ['DOMESTIQUE','PATENTE','FORCE MOTRICE','ECLAIRAGE ADMINISTRATIF','ECLAIRAGE PRIVE','ECLAIRAGE PUBLIC']\n",
    "\n",
    "df = df_raw.copy()\n",
    "df.columns = [c.strip().lower().replace(' ', '_') for c in df.columns]\n",
    "df['date_releve_precedent'] = pd.to_datetime(df['date_releve_precedent'], errors='coerce')\n",
    "df['date_releve_courant'] = pd.to_datetime(df['date_releve_courant'], errors='coerce')\n",
    "for col in ['index_precedent','index_courant']:\n",
    "    df[col] = pd.to_numeric(df.get(col), errors='coerce')\n",
    "df['nb_jour'] = pd.to_numeric(df.get('nb_jour'), errors='coerce').fillna(30).clip(lower=1)\n",
    "df['coefficient'] = pd.to_numeric(df.get('coefficient'), errors='coerce').fillna(1.0).clip(lower=1)\n",
    "df['type_tarif'] = df['type_tarif'].astype(str).str.upper().str.strip().replace('nan','DOMESTIQUE')\n",
    "df.loc[~df['type_tarif'].isin(VALID_TARIFF), 'type_tarif'] = 'DOMESTIQUE'\n",
    "df['consommation'] = ((df['index_courant'] - df['index_precedent']) * df['coefficient']).clip(lower=0).fillna(0)\n",
    "df['date'] = df['date_releve_precedent'].fillna(df['date_releve_courant'])\n",
    "df['mois'] = df['date'].dt.month\n",
    "df['annee'] = df['date'].dt.year\n",
    "before = len(df)\n",
    "df = df.drop_duplicates(subset=['id_client','date_releve_precedent'], keep='last')\n",
    "print(f'Après nettoyage : {len(df)} lignes ({before - len(df)} doublons supprimés)')\n",
    "print(f'Consommation : min={df[\"consommation\"].min():.1f} | max={df[\"consommation\"].max():.1f} | mean={df[\"consommation\"].mean():.1f}')"
])

# ============================================================================
# 4. Feature Engineering
# ============================================================================
md(["---\n", "## 4. Feature Engineering"])

code([
    "df['trimestre'] = df['date'].dt.quarter\n",
    "df['jour_semaine'] = df['date'].dt.dayofweek\n",
    "df['saison'] = df['mois'].map({12:'Hiver',1:'Hiver',2:'Hiver',3:'Printemps',4:'Printemps',5:'Printemps',6:'Ete',7:'Ete',8:'Ete',9:'Automne',10:'Automne',11:'Automne'})\n",
    "df['mois_sin'] = np.sin(2*np.pi*df['mois']/12)\n",
    "df['mois_cos'] = np.cos(2*np.pi*df['mois']/12)\n",
    "df['trimestre_sin'] = np.sin(2*np.pi*df['trimestre']/4)\n",
    "df['trimestre_cos'] = np.cos(2*np.pi*df['trimestre']/4)\n",
    "df['tendance_temps'] = np.arange(len(df))\n",
    "\n",
    "df['jour_ferie'] = 0\n",
    "df['ramadan'] = 0\n",
    "df['vacances'] = df['mois'].isin([7,8,12,1]).astype(int)\n",
    "\n",
    "df = df.sort_values(['id_client','date'])\n",
    "grp = df.groupby('id_client')['consommation']\n",
    "df['lag_1_consommation'] = grp.shift(1)\n",
    "df['lag_2_consommation'] = grp.shift(2)\n",
    "df['lag_3_consommation'] = grp.shift(3)\n",
    "for w in [3,6,12]:\n",
    "    df[f'rolling_mean_{w}'] = grp.transform(lambda x, ww=w: x.shift(1).rolling(ww, min_periods=1).mean())\n",
    "df['rolling_std_3'] = grp.transform(lambda x: x.shift(1).rolling(3, min_periods=1).std()).fillna(0)\n",
    "df['rolling_cv_3'] = (df['rolling_std_3'] / df['rolling_mean_3'].clip(lower=0.001)).fillna(0)\n",
    "df['trend'] = grp.shift(1) - grp.shift(2)\n",
    "df['client_mean_historical'] = grp.transform(lambda x: x.shift(1).expanding(min_periods=1).mean())\n",
    "df['consommation_journaliere'] = df['consommation'] / df['nb_jour'].clip(lower=1)\n",
    "\n",
    "tariff_map = {'DOMESTIQUE':0,'PATENTE':1,'FORCE MOTRICE':2,'ECLAIRAGE ADMINISTRATIF':3,'ECLAIRAGE PRIVE':4,'ECLAIRAGE PUBLIC':5}\n",
    "df['type_tarif_encoded'] = df['type_tarif'].map(tariff_map).fillna(0).astype(int)\n",
    "df['has_high_coefficient'] = (df['coefficient'] > 1).astype(int)\n",
    "df['coefficient_log'] = np.log1p(df['coefficient'])\n",
    "\n",
    "df['consommation_std_hist'] = grp.transform(lambda x: x.shift(1).expanding(min_periods=2).std()).fillna(0)\n",
    "df['consommation_mean_hist'] = grp.transform(lambda x: x.shift(1).expanding(min_periods=1).mean()).fillna(0)\n",
    "df['score_stabilite'] = 1 / (1 + df['consommation_std_hist'])\n",
    "df['score_variation'] = (df['consommation_std_hist'] / df['consommation_mean_hist'].clip(lower=1)).fillna(0)\n",
    "df = df.drop(columns=['consommation_std_hist','consommation_mean_hist'])\n",
    "\n",
    "df = df.replace([np.inf, -np.inf], np.nan)\n",
    "EXCLUDE = {'consommation','id_client','date','neighborhood','client_nom','telephone','email','adresse','num_compteur','tarif','type_tarif','saison','code_releve','date_releve_precedent','date_releve_courant','index_precedent','index_courant','montant','numero_facture','police','agence','quartier'}\n",
    "feature_cols = [c for c in df.columns if c not in EXCLUDE and df[c].dtype in ['float64','int64','int32','float32']]\n",
    "print(f'Features : {len(feature_cols)} colonnes')\n",
    "print(f'Dataset  : {df.shape}')"
])

# ============================================================================
# 5. EDA
# ============================================================================
md(["---\n", "## 5. Analyse Exploratoire (EDA)"])

code([
    "fig, axes = plt.subplots(2, 2, figsize=(16, 10))\n",
    "axes[0,0].hist(df['consommation'], bins=50, color='steelblue', edgecolor='white', alpha=0.8)\n",
    "axes[0,0].set_title('Distribution Consommation')\n",
    "axes[0,0].axvline(df['consommation'].mean(), color='red', linestyle='--', label=f'Moy={df[\"consommation\"].mean():.0f}')\n",
    "axes[0,0].legend()\n",
    "df.groupby('mois')['consommation'].mean().plot(kind='bar', ax=axes[0,1], color='coral', edgecolor='white')\n",
    "axes[0,1].set_title('Consommation Moyenne par Mois')\n",
    "if 'neighborhood' in df.columns and df['neighborhood'].nunique() > 1:\n",
    "    df.groupby('neighborhood')['consommation'].sum().nlargest(10).plot(kind='barh', ax=axes[1,0], color='teal')\n",
    "    axes[1,0].set_title('Top 10 Quartiers')\n",
    "df['type_tarif'].value_counts().plot(kind='pie', ax=axes[1,1], autopct='%1.1f%%')\n",
    "axes[1,1].set_title('Types de Tarif')\n",
    "axes[1,1].set_ylabel('')\n",
    "plt.tight_layout()\n",
    "plt.savefig(OUTPUT_DIR / 'eda_overview.png', dpi=150, bbox_inches='tight')\n",
    "plt.show()"
])

code([
    "ts_global = df.groupby('date')['consommation'].sum().sort_index()\n",
    "fig, ax = plt.subplots(figsize=(16, 5))\n",
    "ts_global.plot(ax=ax, color='steelblue', linewidth=1.5)\n",
    "ax.set_title('Série Temporelle — Consommation Totale SRM')\n",
    "ax.set_ylabel('kWh')\n",
    "plt.tight_layout()\n",
    "plt.savefig(OUTPUT_DIR / 'timeseries.png', dpi=150, bbox_inches='tight')\n",
    "plt.show()"
])

# ============================================================================
# 6. ADF / ACF / PACF
# ============================================================================
md(["---\n", "## 6. Analyse Statistique des Séries Temporelles\n",
    "\n",
    "Test ADF (stationnarité), ACF et PACF (auto-corrélation)."])

code([
    "agg_ts = df.groupby('date')['consommation'].sum().sort_index()\n",
    "\n",
    "adf_result = adfuller(agg_ts.dropna(), autolag='AIC')\n",
    "print('=== Test ADF ===')\n",
    "print(f'Statistique : {adf_result[0]:.4f}')\n",
    "print(f'p-value     : {adf_result[1]:.6f}')\n",
    "for k, v in adf_result[4].items():\n",
    "    print(f'  Critère {k}: {v:.4f}')\n",
    "stationary = adf_result[1] < 0.05\n",
    "print(f'\\nStationnaire : {\"OUI\" if stationary else \"NON\"} (p {\"<\" if stationary else \">=\"} 0.05)')\n",
    "\n",
    "if not stationary:\n",
    "    diff_ts = agg_ts.diff().dropna()\n",
    "    adf_diff = adfuller(diff_ts, autolag='AIC')\n",
    "    print(f'\\n=== ADF après 1ère différence ===')\n",
    "    print(f'Statistique : {adf_diff[0]:.4f} | p-value : {adf_diff[1]:.6f}')\n",
    "    d = 1\n",
    "else:\n",
    "    d = 0\n",
    "\n",
    "fig, axes = plt.subplots(1, 2, figsize=(14, 4))\n",
    "plot_acf(agg_ts.dropna(), ax=axes[0], lags=min(20, len(agg_ts)//2-1))\n",
    "axes[0].set_title('ACF')\n",
    "plot_pacf(agg_ts.dropna(), ax=axes[1], lags=min(20, len(agg_ts)//2-1), method='ywm')\n",
    "axes[1].set_title('PACF')\n",
    "plt.tight_layout()\n",
    "plt.savefig(OUTPUT_DIR / 'acf_pacf.png', dpi=150, bbox_inches='tight')\n",
    "plt.show()"
])

# ============================================================================
# 7. Séparation chronologique
# ============================================================================
md(["---\n", "## 7. Séparation Chronologique et Validation"])

code([
    "panel = df.dropna(subset=feature_cols + ['consommation']).copy().sort_values(['id_client','date']).reset_index(drop=True)\n",
    "split_date = panel['date'].quantile(0.8)\n",
    "train = panel[panel['date'] <= split_date]\n",
    "test = panel[panel['date'] > split_date]\n",
    "X_train, y_train = train[feature_cols].fillna(0).values, train['consommation'].values\n",
    "X_test, y_test = test[feature_cols].fillna(0).values, test['consommation'].values\n",
    "print(f'Train: {len(train)} | Test: {len(test)} | Split: {split_date.strftime(\"%Y-%m\")}')"
])

code([
    "tscv = TimeSeriesSplit(n_splits=5)\n",
    "fig, ax = plt.subplots(figsize=(14, 4))\n",
    "for i, (tr_idx, va_idx) in enumerate(tscv.split(X_train)):\n",
    "    ax.scatter([train['date'].iloc[j] for j in tr_idx], [i]*len(tr_idx), s=1, c='steelblue', label='Train' if i==0 else '')\n",
    "    ax.scatter([train['date'].iloc[j] for j in va_idx], [i]*len(va_idx), s=1, c='coral', label='Validation' if i==0 else '')\n",
    "ax.set_title('TimeSeriesSplit (5 folds)')\n",
    "ax.set_xlabel('Date')\n",
    "ax.set_ylabel('Fold')\n",
    "ax.invert_yaxis()\n",
    "ax.legend()\n",
    "plt.tight_layout()\n",
    "plt.show()"
])

# ============================================================================
# 8. Modèles supervisés + Grid Search
# ============================================================================
md(["---\n", "## 8. Entraînement des Modèles Supervisés\n",
    "\n",
    "Linear Regression (baseline), XGBoost + GridSearch, LightGBM + GridSearch"])

code([
    "def compute_metrics(y_true, y_pred):\n",
    "    y_true, y_pred = np.array(y_true, dtype=float), np.array(y_pred, dtype=float)\n",
    "    mask = np.isfinite(y_true) & np.isfinite(y_pred)\n",
    "    y_true, y_pred = y_true[mask], y_pred[mask]\n",
    "    if len(y_true) == 0: return {'MAE': np.inf, 'RMSE': np.inf, 'R2': -np.inf}\n",
    "    return {'MAE': round(float(mean_absolute_error(y_true, y_pred)), 4),\n",
    "            'RMSE': round(float(np.sqrt(mean_squared_error(y_true, y_pred))), 4),\n",
    "            'R2': round(float(r2_score(y_true, y_pred)), 4)}"
])

md(["### 8.1 Linear Regression (Baseline)"])

code([
    "lr = LinearRegression()\n",
    "lr.fit(X_train, y_train)\n",
    "lr_preds = lr.predict(X_test).clip(min=0)\n",
    "lr_metrics = compute_metrics(y_test, lr_preds)\n",
    "print(f'LinearRegression: MAE={lr_metrics[\"MAE\"]} RMSE={lr_metrics[\"RMSE\"]} R2={lr_metrics[\"R2\"]}')"
])

md(["### 8.2 XGBoost + GridSearchCV"])

code([
    "xgb_params = {'n_estimators':[100,200,300],'max_depth':[4,6,8],'learning_rate':[0.01,0.05,0.1],'subsample':[0.8,1.0]}\n",
    "xgb_grid = GridSearchCV(\n",
    "    XGBRegressor(verbosity=0, random_state=RANDOM_STATE),\n",
    "    xgb_params, cv=tscv, scoring='neg_mean_absolute_error', n_jobs=-1, refit=True\n",
    ")\n",
    "xgb_grid.fit(X_train, y_train)\n",
    "xgb_preds = xgb_grid.predict(X_test).clip(min=0)\n",
    "xgb_metrics = compute_metrics(y_test, xgb_preds)\n",
    "print(f'XGBoost best: {xgb_grid.best_params_}')\n",
    "print(f'XGBoost: MAE={xgb_metrics[\"MAE\"]} RMSE={xgb_metrics[\"RMSE\"]} R2={xgb_metrics[\"R2\"]}')"
])

md(["### 8.3 LightGBM + GridSearchCV"])

code([
    "lgb_params = {'n_estimators':[100,200,300],'num_leaves':[15,31,63],'learning_rate':[0.01,0.05,0.1],'subsample':[0.8,1.0]}\n",
    "lgb_grid = GridSearchCV(\n",
    "    LGBMRegressor(verbose=-1, random_state=RANDOM_STATE),\n",
    "    lgb_params, cv=tscv, scoring='neg_mean_absolute_error', n_jobs=-1, refit=True\n",
    ")\n",
    "lgb_grid.fit(X_train, y_train)\n",
    "lgb_preds = lgb_grid.predict(X_test).clip(min=0)\n",
    "lgb_metrics = compute_metrics(y_test, lgb_preds)\n",
    "print(f'LightGBM best: {lgb_grid.best_params_}')\n",
    "print(f'LightGBM: MAE={lgb_metrics[\"MAE\"]} RMSE={lgb_metrics[\"RMSE\"]} R2={lgb_metrics[\"R2\"]}')"
])

# ============================================================================
# 9. Séries temporelles (SARIMAX + ETS)
# ============================================================================
md(["---\n", "## 9. Modèles de Séries Temporelles (Série Agrégée)\n",
    "\n",
    "SARIMAX et Exponential Smoothing sur la consommation totale SRM mensuelle."])

code([
    "monthly = df.groupby('date')['consommation'].sum().sort_index()\n",
    "monthly.index = pd.DatetimeIndex(monthly.index)\n",
    "print(f'Série mensuelle : {len(monthly)} mois ({monthly.index.min().strftime(\"%Y-%m\")} → {monthly.index.max().strftime(\"%Y-%m\")})')\n",
    "\n",
    "order = (1, d, 1)\n",
    "seasonal_order = (1, 1, 1, 12)\n",
    "print(f'\\nOrdre SARIMAX suggéré : {order}, seasonal={seasonal_order}')"
])

md(["### 9.1 SARIMAX"])

code([
    "try:\n",
    "    sarimax_model = SARIMAX(monthly, order=order, seasonal_order=seasonal_order,\n",
    "                            enforce_stationarity=False, enforce_invertibility=False)\n",
    "    sarimax_result = sarimax_model.fit(disp=False, maxiter=200)\n",
    "    sarimax_fitted = sarimax_result.fittedvalues\n",
    "    sarimax_forecast = sarimax_result.forecast(steps=12)\n",
    "    sarimax_metrics = compute_metrics(monthly.values, sarimax_fitted.values)\n",
    "    print(f'SARIMAX AIC: {sarimax_result.aic:.2f}')\n",
    "    print(f'SARIMAX fitted: MAE={sarimax_metrics[\"MAE\"]} RMSE={sarimax_metrics[\"RMSE\"]} R2={sarimax_metrics[\"R2\"]}')\n",
    "    print(f'Forecast 12 mois: {[round(v,1) for v in sarimax_forecast.values]}')\n",
    "except Exception as e:\n",
    "    print(f'SARIMAX échoué: {e}')\n",
    "    sarimax_forecast = None\n",
    "    sarimax_metrics = {'MAE':np.inf,'RMSE':np.inf,'R2':-np.inf}"
])

md(["### 9.2 Exponential Smoothing"])

code([
    "try:\n",
    "    ets_model = ExponentialSmoothing(monthly, seasonal='add', seasonal_periods=12, trend='add')\n",
    "    ets_result = ets_model.fit(optimized=True)\n",
    "    ets_fitted = ets_result.fittedvalues\n",
    "    ets_forecast = ets_result.forecast(steps=12)\n",
    "    ets_metrics = compute_metrics(monthly.values, ets_fitted.values)\n",
    "    print(f'ETS fitted: MAE={ets_metrics[\"MAE\"]} RMSE={ets_metrics[\"RMSE\"]} R2={ets_metrics[\"R2\"]}')\n",
    "    print(f'Forecast 12 mois: {[round(v,1) for v in ets_forecast.values]}')\n",
    "except Exception as e:\n",
    "    print(f'ETS échoué: {e}')\n",
    "    ets_forecast = None\n",
    "    ets_metrics = {'MAE':np.inf,'RMSE':np.inf,'R2':-np.inf}"
])

# ============================================================================
# 10. Comparaison
# ============================================================================
md(["---\n", "## 10. Comparaison des Performances"])

code([
    "all_models = {\n",
    "    'LinearRegression': lr_metrics,\n",
    "    'XGBoost': xgb_metrics,\n",
    "    'LightGBM': lgb_metrics,\n",
    "    'SARIMAX': sarimax_metrics,\n",
    "    'ExponentialSmoothing': ets_metrics,\n",
    "}\n",
    "\n",
    "comparison_df = pd.DataFrame(all_models).T\n",
    "comparison_df['avg_rank'] = comparison_df[['MAE','RMSE']].rank().mean(axis=1) + (1 - comparison_df['R2'].rank(ascending=False)) / 2\n",
    "comparison_df = comparison_df.sort_values('avg_rank')\n",
    "print('=== Tableau Comparatif ===')\n",
    "print(comparison_df.to_string())\n",
    "\n",
    "best_name = comparison_df.index[0]\n",
    "print(f'\\n>>> Meilleur modèle : {best_name}')"
])

code([
    "fig, axes = plt.subplots(1, 3, figsize=(18, 5))\n",
    "comparison_df['MAE'].plot(kind='bar', ax=axes[0], color='steelblue', edgecolor='white')\n",
    "axes[0].set_title('MAE (plus bas = meilleur)')\n",
    "comparison_df['RMSE'].plot(kind='bar', ax=axes[1], color='coral', edgecolor='white')\n",
    "axes[1].set_title('RMSE (plus bas = meilleur)')\n",
    "comparison_df['R2'].plot(kind='bar', ax=axes[2], color='teal', edgecolor='white')\n",
    "axes[2].set_title('R² (plus haut = meilleur)')\n",
    "plt.tight_layout()\n",
    "plt.savefig(OUTPUT_DIR / 'model_comparison.png', dpi=150, bbox_inches='tight')\n",
    "plt.show()"
])

# ============================================================================
# 11. Estimations vs Réel
# ============================================================================
md(["---\n", "## 11. Estimations vs Valeurs Réelles"])

code([
    "est_df = pd.DataFrame({'reel': y_test, 'estime': lr_preds, 'date': test['date'].values}) if best_name == 'LinearRegression' else\\\n",
    "         pd.DataFrame({'reel': y_test, 'estime': xgb_preds, 'date': test['date'].values}) if best_name == 'XGBoost' else\\\n",
    "         pd.DataFrame({'reel': y_test, 'estime': lgb_preds, 'date': test['date'].values})\n",
    "est_df['erreur'] = est_df['reel'] - est_df['estime']\n",
    "est_df['erreur_pct'] = np.where(est_df['reel'] > 0, np.abs(est_df['erreur']) / est_df['reel'] * 100, 0)\n",
    "print(f'MAPE   : {est_df[\"erreur_pct\"].mean():.1f}%')\n",
    "print(f'Dans ±10% : {(est_df[\"erreur_pct\"] <= 10).mean()*100:.1f}%')\n",
    "print(f'Dans ±20% : {(est_df[\"erreur_pct\"] <= 20).mean()*100:.1f}%')\n",
    "\n",
    "fig, axes = plt.subplots(1, 2, figsize=(16, 5))\n",
    "axes[0].scatter(est_df['reel'], est_df['estime'], alpha=0.3, s=10, c='steelblue')\n",
    "mx = max(est_df['reel'].max(), est_df['estime'].max())\n",
    "axes[0].plot([0, mx], [0, mx], 'r--', linewidth=1)\n",
    "axes[0].set_xlabel('Réel')\n",
    "axes[0].set_ylabel('Estimé')\n",
    "axes[0].set_title('Réel vs Estimé')\n",
    "axes[1].hist(est_df['erreur_pct'].clip(upper=100), bins=50, color='steelblue', edgecolor='white')\n",
    "axes[1].set_title('Distribution Erreur %')\n",
    "axes[1].set_xlabel('Erreur (%)')\n",
    "plt.tight_layout()\n",
    "plt.savefig(OUTPUT_DIR / 'estimation_vs_real.png', dpi=150, bbox_inches='tight')\n",
    "plt.show()"
])

# ============================================================================
# 12. Prévisions futures
# ============================================================================
md(["---\n", "## 12. Prévisions Futures (12 mois)"])

code([
    "future_months = pd.date_range(start=monthly.index[-1] + pd.offsets.MonthBegin(1), periods=12, freq='MS')\n",
    "\n",
    "if sarimax_forecast is not None:\n",
    "    fig, ax = plt.subplots(figsize=(16, 5))\n",
    "    monthly.plot(ax=ax, label='Historique', color='steelblue')\n",
    "    sarimax_plot = pd.Series(sarimax_forecast.values, index=future_months)\n",
    "    sarimax_plot.plot(ax=ax, label='SARIMAX', color='coral', linestyle='--')\n",
    "    if ets_forecast is not None:\n",
    "        ets_plot = pd.Series(ets_forecast.values, index=future_months)\n",
    "        ets_plot.plot(ax=ax, label='ETS', color='teal', linestyle='--')\n",
    "    ax.axvline(monthly.index[-1], color='gray', linestyle=':', alpha=0.5)\n",
    "    ax.set_title('Prévisions Futures — Consommation Totale SRM')\n",
    "    ax.set_ylabel('kWh')\n",
    "    ax.legend()\n",
    "    plt.tight_layout()\n",
    "    plt.savefig(OUTPUT_DIR / 'forecast.png', dpi=150, bbox_inches='tight')\n",
    "    plt.show()"
])

# ============================================================================
# 13. Feature Importance
# ============================================================================
md(["---\n", "## 13. Importance des Features"])

code([
    "best_tree = xgb_grid.best_estimator_ if best_name == 'XGBoost' else lgb_grid.best_estimator_ if best_name == 'LightGBM' else None\n",
    "if best_tree is not None and hasattr(best_tree, 'feature_importances_'):\n",
    "    imp = pd.Series(best_tree.feature_importances_, index=feature_cols).sort_values(ascending=True).tail(15)\n",
    "    fig, ax = plt.subplots(figsize=(10, 6))\n",
    "    imp.plot(kind='barh', ax=ax, color='steelblue')\n",
    "    ax.set_title(f'Top 15 Features — {best_name}')\n",
    "    plt.tight_layout()\n",
    "    plt.savefig(OUTPUT_DIR / 'feature_importance.png', dpi=150, bbox_inches='tight')\n",
    "    plt.show()"
])

# ============================================================================
# 14. Sauvegarde
# ============================================================================
md(["---\n", "## 14. Sauvegarde des Modèles"])

code([
    "models_to_save = {'LinearRegression': lr, 'XGBoost': xgb_grid.best_estimator_, 'LightGBM': lgb_grid.best_estimator_}\n",
    "for name, model in models_to_save.items:\n",
    "    joblib.dump(model, MODELS_DIR / f'{name.lower()}.pkl')\n",
    "    print(f'Sauvegardé : {name}')\n",
    "\n",
    "registry = {\n",
    "    'best_model': best_name,\n",
    "    'all_metrics': {k: v for k, v in all_models.items()},\n",
    "    'training_date': datetime.now().isoformat(),\n",
    "    'n_samples_train': len(train),\n",
    "    'n_samples_test': len(test),\n",
    "    'n_features': len(feature_cols),\n",
    "    'sarimax_order': list(order),\n",
    "    'sarimax_seasonal': list(seasonal_order),\n",
    "}\n",
    "with open(MODELS_DIR.parent / 'registry.json', 'w') as f:\n",
    "    json.dump(registry, f, indent=2, default=str)\n",
    "print(f'\\nRegistry sauvegardé : {best_name}')\n",
    "print(f'Métriques finales : {all_models[best_name]}')"
])

# ============================================================================
# Build notebook
# ============================================================================
notebook = {
    "nbformat": 4,
    "nbformat_minor": 5,
    "metadata": {
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
        "language_info": {"name": "python", "version": "3.13.0"},
    },
    "cells": cells,
}

output_path = os.path.join(os.path.dirname(__file__), "notebooks", "SRM_Energy_Pipeline.ipynb")
os.makedirs(os.path.dirname(output_path), exist_ok=True)
with open(output_path, "w", encoding="utf-8") as f:
    json.dump(notebook, f, indent=1, ensure_ascii=False)
print(f"Notebook saved: {output_path}")
print(f"Cells: {len(cells)}")
