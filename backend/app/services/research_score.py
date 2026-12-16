import numpy as np
from scipy.stats import spearmanr

def explanation_stability(current_shap, previous_three):
    """Mean Spearman rank correlation against the previous three rebalance-date SHAP vectors."""
    if len(previous_three) != 3:
        return None  # paper defines three prior monthly rebalance dates
    correlations = []
    for old in previous_three:
        result = spearmanr(current_shap, old, nan_policy="omit").statistic
        correlations.append(0.0 if not np.isfinite(result) else float(result))
    # Map correlation [-1,1] into [0,1] for the screening score's E input.
    raw_mean = float(np.mean(correlations))
    return {"raw_mean_spearman": raw_mean, "normalized_esi": (raw_mean + 1.0) / 2.0}

def model_disagreement(rank_rf, rank_xgb, rank_lstm):
    """Standard deviation of the three base-model rank percentiles."""
    return float(np.std([rank_rf, rank_xgb, rank_lstm], ddof=0))

def screening_score(rank_percentile, normalized_esi, disagreement, alpha=1.0, beta=1.0):
    """S = R * E^alpha * (1-D)^beta; inputs E and D must be normalized to [0,1]."""
    r = float(np.clip(rank_percentile, 0, 1))
    e = float(np.clip(normalized_esi, 0, 1))
    d = float(np.clip(disagreement, 0, 1))
    return r * (e ** alpha) * ((1 - d) ** beta)
