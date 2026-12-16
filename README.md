# StockMind AI — Enterprise Architecture (Milestone 1)

React + FastAPI + SQLAlchemy + PostgreSQL-ready + research-methodology modules.

## What works in this milestone
- Premium responsive React dashboard with dark/light theme.
- FastAPI backend with health, stock-universe and market-data endpoints.
- Daily historical OHLCV ingestion through yfinance for a small starter universe.
- Persistent database using SQLite by default (zero database server setup); PostgreSQL supported through `DATABASE_URL`.
- Feature engineering: 5/21/63-day momentum, rolling volatility, drawdown, volume change, RSI, MACD.
- Research-methodology modules scaffolded for relative-return target, RF/XGBoost/LSTM, Ridge stacking, SHAP, ESI, disagreement and screening score.

## Important honest scope
This is the first runnable enterprise-architecture milestone, not a claim that all research experiments are complete. The starter universe is deliberately small (10 US + 10 NSE symbols). Expand it only after data ingestion is verified. The paper's original intended universe is S&P 500; the paper says initial walk-forward studies will be on S&P 500 followed by Indian-market analysis. NSE is therefore an extension in this project.
The paper specifies a 5-year training window, subsequent-year tuning, next-month testing and monthly rolling walk-forward evaluation. A valid full evaluation needs point-in-time constituents, delisted stocks and historical data; do not report fabricated performance.
The paper's abstract/proposed method uses 21-trading-day relative returns, RF, XGBoost and LSTM (last 60 days), Ridge stacking, SHAP, ESI from previous three rebalance dates, model disagreement, and score S = R * E^alpha * (1-D)^beta. Reason cards use the three most positive SHAP features and predefined phrases.
`yfinance` is a convenient prototype source, not a guaranteed real-time/exchange-authorized feed. It primarily provides daily historical data and may be delayed, incomplete or rate-limited. Intraday/live feeds require a suitable provider and terms/subscription.

## Windows prerequisites
- Python 3.11 or 3.12
- Node.js LTS
- VS Code
- Optional: Docker Desktop for PostgreSQL

## Run backend (PowerShell)
Open terminal in `backend`:
```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```
If PowerShell blocks activation, avoid changing execution policy: use
```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```
Backend: http://127.0.0.1:8000
API docs: http://127.0.0.1:8000/docs

## Run frontend
Open a second terminal in `frontend`:
```powershell
npm install
npm run dev
```
Frontend: http://localhost:5173

## PostgreSQL (optional)
Copy `.env.example` to `.env`, set `DATABASE_URL`, then start the included compose service:
```powershell
docker compose up -d db
```
Example URL:
`postgresql+psycopg://stockmind:stockmind_dev_password@localhost:5432/stockmind`
Without `.env`, the backend uses `backend/stockmind.db` (persistent local SQLite).

## First demo
1. Start backend and frontend.
2. In the web app choose S&P 500, NSE India or Both.
3. Click **Sync daily history**.
4. Wait for provider download; results are saved to the database with market, symbol, trade date and fetch timestamp.
5. Check API docs and dashboard records.

## Research formula implementation notes
- Target: `r_i(t→t+21) - median_j(r_j(t→t+21))`.
- ESI: mean of Spearman correlations between current SHAP vector and vectors at previous 3 monthly rebalance dates.
- Disagreement: standard deviation of the three base-model rank percentiles.
- Screening score: `S = R * E^alpha * (1-D)^beta`, with alpha/beta selected on validation data. This code exposes the formula but parameter tuning and walk-forward evaluation are later milestones.
- The paper normalises features cross-sectionally per date and removes highly correlated features before training.

## Milestone 2 frontend update
- Sidebar items now open separate workspace views instead of only changing the page heading.
- Refresh uses parallel API requests, a 15-second timeout, visible errors, and a loading state.
- Overview charts use saved historical closing prices (not generated demo points).
- AI Screener shows a transparent historical-momentum pre-screen from available stored data; it is not presented as a trained AI prediction.
- Stock Intelligence shows saved price history and basic historical metrics.
- Watchlist is saved in browser local storage.
- Data Center supports searching loaded price rows.
- Model Lab, Explainable AI, Stability Lab and Backtesting show the current implementation status and avoid inventing model outputs. Model training, SHAP calculations and a valid walk-forward backtest still need to be implemented and validated.

## Updating an existing Windows project
1. Stop the frontend and backend terminals with `Ctrl+C`.
2. Make a backup copy of your current project folder.
3. Copy the updated `frontend/src/App.jsx`, `frontend/src/style.css`, and `backend/app/main.py` from this ZIP into the same paths in your project, replacing the old files.
4. Start the backend from the `backend` folder: `..\\backend\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --reload` (or activate the backend virtual environment and run `uvicorn app.main:app --reload`).
5. Start the frontend from the `frontend` folder: `npm run dev`.
6. Open `http://localhost:5173` and click Refresh. If the browser still shows an old version, press `Ctrl+Shift+R` once.

The ZIP intentionally excludes `.venv`, `node_modules`, `.env` and local database files. Reinstall dependencies on the target computer with the commands above if needed. Do not share real API keys or passwords.
## Project Screenshots

### 1. Overview Dashboard
![Overview Dashboard](01-Overview-Dashboard.jpg)

### 2. Stock Intelligence
![Stock Intelligence](02-Stock-Intelligence.jpg)

### 3. Explainable AI
![Explainable AI](03-Explainable-AI.jpg)

### 4. Stability Lab
![Stability Lab](04-Stability-Lab.jpg)

### 5. Backtesting
![Backtesting](05-Backtesting.jpg)

### 6. Data Center
![Data Center](06-Data-Center.jpg)
