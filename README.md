# DisasterIQ — Hybrid AI + Geospatial Disaster Intelligence System

**Gokaraju Rangaraju Institute of Engineering and Technology · Department of AIML · 2026**  
**Team:** Mani Chandra (Lead) · Achyuth · Rakshith

---

## Overview

A full-stack web application that predicts disasters using:
- **Random Forest ML** — 94% accuracy on 500 environmental records
- **CNN Satellite Analysis** — post-disaster damage classification across 10 zones
- **Constraint-Based Optimiser** — emergency resource allocation for 100 regions

---

## Project Structure

```
disasteriq/
├── backend/
│   ├── app.py              # Flask API server (all endpoints)
│   ├── train_model.py      # Model training script (run once)
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # SPA entry point
│   ├── css/
│   │   ├── main.css        # Global styles, tokens, components
│   │   └── nav.css         # Navigation + layout
│   └── js/
│       ├── main.js         # SPA router + app bootstrap
│       ├── api.js          # All API calls (fetch wrapper)
│       ├── ui.js           # Shared UI helpers (bars, toast, canvas charts)
│       ├── map.js          # SVG interactive risk map class
│       ├── page-home.js    # Home page (hero + dashboard)
│       ├── page-map.js     # Geospatial map + satellite gallery
│       ├── page-predict.js # Live ML predictor form
│       ├── page-data.js    # Filterable data explorer
│       ├── page-models.js  # ML metrics + confusion matrix
│       └── page-team.js    # Team + university info
├── data/
│   ├── disaster_enhanced_data_set.csv   # 500 records, 18 features
│   ├── resoruce_data_set.csv            # 100 regions, resource data
│   └── data_set_4.csv                  # Raw dataset (11 features)
├── models/
│   ├── rf_model.pkl         # Trained Random Forest (auto-generated)
│   ├── label_encoder.pkl    # Label encoder (auto-generated)
│   └── metrics.json         # Model performance metrics (auto-generated)
├── start.sh                 # Quick start script (Linux/Mac)
├── start.bat                # Quick start script (Windows)
└── README.md
```

---

## Setup & Running

### Prerequisites
- Python 3.9+
- pip

### Step 1 — Install dependencies

```bash
cd disasteriq/backend
pip install -r requirements.txt
```

### Step 2 — Train the model (run once)

```bash
python train_model.py
```

This trains the Random Forest on your data and saves:
- `models/rf_model.pkl` — trained model
- `models/label_encoder.pkl` — categorical encoder
- `models/metrics.json` — performance metrics

### Step 3 — Start the server

```bash
python app.py
```

Or use the convenience scripts from the project root:

```bash
# Linux / Mac
./start.sh

# Windows
start.bat
```

### Step 4 — Open the site

Visit **http://localhost:5000** in your browser.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |
| GET | `/api/stats` | Dashboard summary statistics |
| GET | `/api/model/metrics` | ML model performance metrics |
| POST | `/api/model/predict` | Live disaster probability prediction |
| GET | `/api/area/search` | Search cities/regions with geospatial baseline |
| POST | `/api/area/assess` | Full area disaster assessment & evacuation routes |
| POST | `/api/alert/dispatch` | Multi-agency emergency dispatch & SMS broadcast (+91 9390823264) |
| GET | `/api/map/points` | 100 geo-points with risk scores |
| GET | `/api/data/disaster` | Paginated dataset (filterable) |
| GET | `/api/data/resources` | Resource allocation data |
| GET | `/api/data/satellite` | Satellite imagery metadata |
| GET | `/api/data/chart/rainfall` | Rainfall distribution bins |
| GET | `/api/data/chart/vulnerability` | Vulnerability index distribution |

### Prediction API — example request

```bash
curl -X POST http://localhost:5000/api/model/predict \
  -H "Content-Type: application/json" \
  -d '{
    "temperature": 35,
    "rainfall": 250,
    "humidity": 85,
    "wind_speed": 70,
    "soil_moisture": 60,
    "river_level": 9.5,
    "population_density": 1500,
    "past_disaster_count": 4,
    "elevation": 30,
    "distance_to_river": 2.0,
    "distance_to_coast": 40,
    "land_use_type": "Urban"
  }'
```

**Response:**
```json
{
  "disaster_probability": 0.8734,
  "disaster_predicted": 1,
  "risk_level": "HIGH",
  "computed_features": {
    "flood_risk_index": 1187.5,
    "coastal_risk_index": 0.7143,
    "vulnerability_index": 6000.0,
    "land_use_encoded": 3
  }
}
```

---

## Dataset Features

| Feature | Description | Unit |
|---------|-------------|------|
| temperature | Air temperature | °C |
| rainfall | Accumulated rainfall | mm |
| humidity | Relative humidity | % |
| wind_speed | Wind velocity | km/h |
| soil_moisture | Soil saturation | % |
| river_level | River water level | m |
| population_density | People per km² | /km² |
| past_disaster_count | Historical disasters | count |
| elevation | Area elevation | m |
| distance_to_river | Distance to nearest river | km |
| distance_to_coast | Distance to coast | km |
| flood_risk_index | Engineered: rainfall×river/distance | index |
| coastal_risk_index | Engineered: coastal proximity score | 0–1 |
| vulnerability_index | Engineered: pop×past_disasters | index |
| land_use_type | Urban/Rural/Forest/Industrial | category |

**Target:** `disaster_occurred` (0 = No, 1 = Yes)

---

## Model Performance

| Metric | Score |
|--------|-------|
| Accuracy | 94.0% |
| Precision | 97.7% |
| Recall | 89.4% |
| F1 Score | 93.3% |
| ROC-AUC | 99.4% |
| 5-fold CV | 94.8% ± 2.3% |

---

## Pages

| Page | Route | Description |
|------|-------|-------------|
| Home | `#home` | Hero, stats dashboard, feature charts, pipeline |
| Map | `#map` | High-res Leaflet satellite/street maps, area disaster search, live telemetry, evacuation orders |
| Predictor | `#predict` | Live Random Forest predictor with auto-fill region profiles & live weather |
| Data | `#data` | Filterable table explorer (both datasets) |
| Models | `#models` | ML metrics, confusion matrix, charts |
| Team | `#team` | Team cards, papers, university info |
