#!/bin/bash
# DisasterIQ — Quick Start Script
# Usage: ./start.sh

set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo "  ┌──────────────────────────────────────┐"
echo "  │         DisasterIQ — Startup          │"
echo "  │    GRIET · AIML · 2026               │"
echo "  └──────────────────────────────────────┘"
echo ""

# Check Python
if ! command -v python3 &>/dev/null; then
  echo "❌  Python 3 not found. Please install Python 3.9+"
  exit 1
fi

# Install dependencies
echo "📦  Installing dependencies..."
pip install -r backend/requirements.txt -q

# Train model if not already trained
if [ ! -f "models/rf_model.pkl" ]; then
  echo "🤖  Training Random Forest model (first run)..."
  python backend/train_model.py
else
  echo "✅  Model already trained — skipping."
fi

echo ""
echo "🚀  Starting Flask server on http://localhost:5000"
echo "    Press Ctrl+C to stop."
echo ""

python backend/app.py
