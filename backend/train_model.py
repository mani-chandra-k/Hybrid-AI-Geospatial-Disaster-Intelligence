"""
train_model.py
==============
Trains the Random Forest disaster prediction model and saves it to disk.
Run once before starting the server: python train_model.py
"""

import os, json, joblib, sys
if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, roc_auc_score, confusion_matrix, classification_report
)

BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR   = BASE_DIR if os.path.exists(os.path.join(BASE_DIR, 'data')) else os.path.abspath(os.path.join(BASE_DIR, '..'))
DATA_DIR   = os.path.join(ROOT_DIR, 'data')
MODELS_DIR = os.path.join(ROOT_DIR, 'models')
os.makedirs(MODELS_DIR, exist_ok=True)

# ── Load data ──────────────────────────────────────────────────────────────
df = pd.read_csv(os.path.join(DATA_DIR, 'disaster_enhanced_data_set.csv'))
print(f"Loaded {len(df)} records with {len(df.columns)} features")

# ── Encode categorical ─────────────────────────────────────────────────────
le = LabelEncoder()
df['land_use_encoded'] = le.fit_transform(df['land_use_type'])

FEATURES = [
    'temperature', 'rainfall', 'humidity', 'wind_speed', 'soil_moisture',
    'river_level', 'population_density', 'past_disaster_count',
    'elevation', 'distance_to_river', 'distance_to_coast',
    'flood_risk_index', 'coastal_risk_index', 'vulnerability_index',
    'land_use_encoded'
]
TARGET = 'disaster_occurred'

X = df[FEATURES]
y = df[TARGET]

# ── Train / test split ─────────────────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# ── Train Random Forest ────────────────────────────────────────────────────
clf = RandomForestClassifier(
    n_estimators=200,
    max_depth=12,
    min_samples_split=5,
    min_samples_leaf=2,
    random_state=42,
    n_jobs=-1
)
clf.fit(X_train, y_train)

# ── Evaluate ───────────────────────────────────────────────────────────────
y_pred  = clf.predict(X_test)
y_proba = clf.predict_proba(X_test)[:, 1]

metrics = {
    "accuracy":  round(accuracy_score(y_test, y_pred),  4),
    "precision": round(precision_score(y_test, y_pred), 4),
    "recall":    round(recall_score(y_test, y_pred),    4),
    "f1":        round(f1_score(y_test, y_pred),        4),
    "roc_auc":   round(roc_auc_score(y_test, y_proba),  4),
    "confusion_matrix": confusion_matrix(y_test, y_pred).tolist(),
    "n_train": len(X_train),
    "n_test":  len(X_test),
    "features": FEATURES,
}

# Feature importances
importances = dict(zip(FEATURES, clf.feature_importances_.round(4).tolist()))
importances_sorted = dict(sorted(importances.items(), key=lambda x: x[1], reverse=True))
metrics["feature_importances"] = importances_sorted

print("\n-- Model Performance -----------------------------")
print(f"  Accuracy : {metrics['accuracy']:.4f}")
print(f"  Precision: {metrics['precision']:.4f}")
print(f"  Recall   : {metrics['recall']:.4f}")
print(f"  F1       : {metrics['f1']:.4f}")
print(f"  ROC-AUC  : {metrics['roc_auc']:.4f}")
print("\nTop 5 features:")
for feat, imp in list(importances_sorted.items())[:5]:
    print(f"  {feat:<28} {imp:.4f}")

# Cross-validation
cv_scores = cross_val_score(clf, X, y, cv=5, scoring='accuracy')
metrics["cv_mean"] = round(cv_scores.mean(), 4)
metrics["cv_std"]  = round(cv_scores.std(),  4)
print(f"\n5-fold CV: {cv_scores.mean():.4f} +/- {cv_scores.std():.4f}")
print(classification_report(y_test, y_pred))

# ── Save model + metadata ──────────────────────────────────────────────────
joblib.dump(clf, os.path.join(MODELS_DIR, 'rf_model.pkl'))
joblib.dump(le,  os.path.join(MODELS_DIR, 'label_encoder.pkl'))

with open(os.path.join(MODELS_DIR, 'metrics.json'), 'w') as f:
    json.dump(metrics, f, indent=2)

print(f"\n[OK] Model saved to models/rf_model.pkl")
print(f"[OK] Metrics saved to models/metrics.json")
