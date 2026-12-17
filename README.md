# AI-Powered Stock Market Prediction & Intelligent Stock Screener

## 🚀 Live Demo

**StockMind AI is now live!**

🌐 **Live Website:** https://stockmind-ai-frontend.onrender.com

### Project Deployment
- Frontend: Render Static Site
- Backend: Render Web Service
- Database: PostgreSQL

Explore the live application and its AI-powered stock market screening features.
An AI-powered stock market analysis and intelligent screening platform built using React, FastAPI, Python, and SQLAlchemy. The project combines historical market data, technical indicators, machine learning research modules, and explainable AI concepts to support stock analysis and screening.

## Project Overview

The platform provides a centralized dashboard for exploring stock market data, monitoring historical price movements, analyzing stock performance, and organizing stocks through intelligent screening concepts.

It is developed using a modular enterprise-style architecture with a React frontend, FastAPI backend, and persistent database support.

## Key Features

- **Interactive Dashboard:** Responsive dashboard with dark and light themes.
- **Stock Intelligence:** Historical stock price analysis and basic financial metrics.
- **AI Stock Screener:** Historical momentum-based screening using available stored market data.
- **Explainable AI:** Research modules designed around SHAP-based feature explanations.
- **Stability Lab:** Research framework for analyzing model stability and consistency.
- **Backtesting:** Dedicated workspace for future historical strategy evaluation.
- **Watchlist:** Save and manage selected stocks using browser storage.
- **Data Center:** Search and explore stored historical stock records.
- **Market Data Integration:** Historical OHLCV data ingestion using yfinance.
- **Database Support:** SQLite by default, with PostgreSQL compatibility.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, JavaScript, CSS |
| Backend | Python, FastAPI |
| Database | SQLite, PostgreSQL |
| ORM | SQLAlchemy |
| Data Processing | Pandas, NumPy |
| Market Data | yfinance |
| Machine Learning Research | Random Forest, XGBoost, LSTM, Ridge |
| Explainable AI Research | SHAP |
| Development Tools | VS Code, Git, GitHub |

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

## Research Methodology

The project architecture is designed around a research methodology involving:

- 21-trading-day relative-return targets.
- Random Forest, XGBoost, and LSTM model concepts.
- Ridge stacking methodology.
- SHAP-based feature importance and explanations.
- Explainable Stability Index (ESI).
- Model disagreement analysis.
- Combined stock screening score.

The proposed screening score is:

`S = R × E^alpha × (1-D)^beta`

Where R represents relative performance, E represents model stability, and D represents model disagreement.

These are research implementation modules; complete model training, parameter tuning, SHAP calculations, and validated walk-forward evaluation remain future development milestones.

## Installation and Setup

### Prerequisites

- Python 3.11 or 3.12
- Node.js LTS
- VS Code
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Khushi-0018/AI-Powered-Stock-Market-Prediction-and-Intelligent-Stock-Screener.git
```

### 2. Run the Backend

Open a terminal:

```bash
cd AI-Powered-Stock-Market-Prediction-and-Intelligent-Stock-Screener/backend

py -3.12 -m venv .venv

.\.venv\Scripts\Activate.ps1

python -m pip install -r requirements.txt

uvicorn app.main:app --reload
```

Backend URL: http://127.0.0.1:8000

API Documentation: http://127.0.0.1:8000/docs

### 3. Run the Frontend

Open another terminal:

```bash
cd AI-Powered-Stock-Market-Prediction-and-Intelligent-Stock-Screener/frontend

npm install

npm run dev
```

Frontend URL: http://localhost:5173

## Database Configuration

The application uses SQLite by default, requiring no separate database server.

PostgreSQL is also supported through the `DATABASE_URL` environment variable and the included Docker Compose configuration.

Refer to `.env.example` for the configuration template. Never upload actual passwords or API keys.

## Current Implementation Status

The current milestone includes:

- Responsive React dashboard.
- FastAPI backend and API endpoints.
- Historical market data ingestion.
- Persistent database storage.
- Stock intelligence and historical data exploration.
- Watchlist and Data Center functionality.
- Research methodology modules and dedicated workspaces.

### Current Limitations

- Market data is primarily historical and may be delayed or incomplete.
- The starter stock universe is intentionally limited.
- Complete model training and validation are not yet implemented.
- SHAP calculations and validated backtesting remain future milestones.
- Live intraday market feeds require a suitable external provider.

## Future Scope

- Complete machine learning model training and optimization.
- Implement validated stock price prediction.
- Integrate advanced Explainable AI visualizations.
- Develop reliable walk-forward backtesting.
- Expand the stock universe and historical datasets.
- Integrate suitable real-time market data providers.
- Improve model stability and prediction reliability.

## Author

**Khushi Hingmire**

GitHub: https://github.com/Khushi-0018

---

*Developed as an AI and machine learning-based stock market analysis and screening project.*
