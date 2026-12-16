"""Research model training utilities. Train only on chronologically eligible data."""
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.impute import SimpleImputer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import TimeSeriesSplit
from xgboost import XGBRegressor

def build_base_models(random_state=42):
    return {
        "random_forest": RandomForestRegressor(n_estimators=300, min_samples_leaf=5,
                                               random_state=random_state, n_jobs=-1),
        "xgboost": XGBRegressor(n_estimators=400, max_depth=3, learning_rate=0.03,
                                subsample=0.8, colsample_bytree=0.8,
                                objective="reg:squarederror", random_state=random_state)
    }

def build_lstm(input_shape):
    """LSTM consumes a rolling sequence of the last 60 days of features, as specified in paper."""
    from tensorflow.keras import Sequential
    from tensorflow.keras.layers import Input, LSTM, Dropout, Dense
    model = Sequential([Input(shape=input_shape), LSTM(64), Dropout(0.2), Dense(32, activation="relu"), Dense(1)])
    model.compile(optimizer="adam", loss="mse")
    return model

def build_stacker():
    return make_pipeline(SimpleImputer(), StandardScaler(), Ridge(alpha=1.0))

def rank_percentiles(predictions):
    """Cross-sectional percentile ranks per rebalance date; larger prediction gets larger percentile."""
    import pandas as pd
    return pd.Series(predictions).rank(pct=True, method="average").to_numpy()
