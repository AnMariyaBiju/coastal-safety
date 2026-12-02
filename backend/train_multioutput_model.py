"""
Multi-Output Coastal Safety ML Model
Predicts multiple coastal safety indicators simultaneously
"""

import pandas as pd
import numpy as np
import joblib
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.multioutput import MultiOutputRegressor, MultiOutputClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import mean_squared_error, r2_score, mean_absolute_error, accuracy_score
import os
import warnings

warnings.filterwarnings('ignore')

print('🚀 Starting Multi-Output AI Model Training...')
print('='*70)

# Configuration
DATASET_FILE = 'enhanced_coastal_safety_dataset.csv'
REGRESSOR_MODEL_FILE = 'multioutput_regressor_model.pkl'
CLASSIFIER_MODEL_FILE = 'multioutput_classifier_model.pkl'
ENCODER_FILE = 'encoders.pkl'
SCALER_FILE = 'scaler.pkl'

# Target variables
REGRESSION_TARGETS = [
    'wind_speed_mps',
    'wave_height_m',
    'rainfall_mm',
    'tide_level_m',
    'historical_incident_count',
    'seasonal_risk_factor',
    'weather_severity',
    'tourism_factor',
    'emergency_services_distance_km'
]

CLASSIFICATION_TARGETS = [
    'cyclone_flag',  # Binary classification (0 or 1)
    'risk_level'     # Categorical classification
]

# Input features (excluding target variables and non-predictive columns)
INPUT_FEATURES = [
    'year', 'month', 'day_of_year',
    'uv_index', 'water_quality_score',
    'population_density', 'infrastructure_vulnerability',
    'combined_risk_score', 'vulnerability_index',
    'location_encoded', 'season_encoded'
]

if os.path.exists(DATASET_FILE):
    print(f'📊 Loading dataset: {DATASET_FILE}')
    df = pd.read_csv(DATASET_FILE)
    print(f'📈 Dataset shape: {df.shape}')
    
    # =====================================================
    # STEP 1: DATA PREPROCESSING
    # =====================================================
    print('\n' + '='*70)
    print('STEP 1: DATA PREPROCESSING')
    print('='*70)
    
    # Handle missing values in encoded columns
    print('\n🔍 Handling missing values...')
    df_clean = df.copy()
    
    # For encoded columns, fill with mode or 0
    for col in ['location_encoded', 'season_encoded', 'risk_level_encoded']:
        if col in df_clean.columns and df_clean[col].isna().sum() > 0:
            df_clean[col] = df_clean[col].fillna(df_clean[col].mode()[0] if len(df_clean[col].mode()) > 0 else 0)
    
    # Get all rows without NaN in required columns
    required_cols = INPUT_FEATURES + REGRESSION_TARGETS + CLASSIFICATION_TARGETS
    valid_mask = df_clean[required_cols].notna().all(axis=1)
    df_clean = df_clean[valid_mask]
    
    print(f'✅ Clean dataset: {len(df_clean)} rows (removed {len(df) - len(df_clean)} rows with missing data)')
    
    # =====================================================
    # STEP 2: ENCODE CATEGORICAL VARIABLES
    # =====================================================
    print('\n' + '='*70)
    print('STEP 2: ENCODE CATEGORICAL VARIABLES')
    print('='*70)
    
    encoders = {}
    
    # Encode 'risk_level' if it's categorical
    if df_clean['risk_level'].dtype == 'object':
        le_risk = LabelEncoder()
        df_clean['risk_level_encoded_target'] = le_risk.fit_transform(df_clean['risk_level'])
        encoders['risk_level'] = le_risk
        print(f'✅ Encoded risk_level: {list(le_risk.classes_)}')
    else:
        df_clean['risk_level_encoded_target'] = df_clean['risk_level']
    
    # cyclone_flag is already numeric
    print(f'✅ cyclone_flag is numeric (binary: {sorted(df_clean["cyclone_flag"].unique())})')
    
    print(f'\n📊 Encoding Summary:')
    print(f'   - risk_level classes: {list(encoders["risk_level"].classes_) if "risk_level" in encoders else "Already numeric"}')
    
    # =====================================================
    # STEP 3: PREPARE INPUT AND OUTPUT DATA
    # =====================================================
    print('\n' + '='*70)
    print('STEP 3: PREPARE INPUT AND OUTPUT DATA')
    print('='*70)
    
    X = df_clean[INPUT_FEATURES].copy()
    
    # Regression targets (convert to numpy for indexing)
    y_regression = df_clean[REGRESSION_TARGETS].values
    
    # Classification targets
    y_classification = df_clean[['cyclone_flag', 'risk_level_encoded_target']].values
    
    print(f'\n✅ Input Features (X): {len(INPUT_FEATURES)} features')
    print(f'   {INPUT_FEATURES}')
    
    print(f'\n✅ Regression Targets: {len(REGRESSION_TARGETS)} outputs')
    for i, col in enumerate(REGRESSION_TARGETS, 1):
        print(f'   {i}. {col}')
    
    print(f'\n✅ Classification Targets: {len(CLASSIFICATION_TARGETS)} outputs')
    for i, col in enumerate(CLASSIFICATION_TARGETS, 1):
        print(f'   {i}. {col}')
    
    # =====================================================
    # STEP 4: TRAIN-TEST SPLIT
    # =====================================================
    print('\n' + '='*70)
    print('STEP 4: TRAIN-TEST SPLIT')
    print('='*70)
    
    # 70-30 split for training and testing
    X_train, X_test, y_reg_train, y_reg_test, y_clf_train, y_clf_test = train_test_split(
        X, y_regression, y_classification,
        test_size=0.3,
        random_state=42
    )
    
    print(f'\n📊 Data Split:')
    print(f'   Training samples: {len(X_train)}')
    print(f'   Testing samples: {len(X_test)}')
    print(f'   Feature dimensions: {X_train.shape[1]}')
    
    # =====================================================
    # STEP 5: SCALE FEATURES
    # =====================================================
    print('\n' + '='*70)
    print('STEP 5: SCALE FEATURES')
    print('='*70)
    
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    print(f'✅ Features scaled using StandardScaler')
    
    # =====================================================
    # STEP 6: TRAIN REGRESSION MODEL
    # =====================================================
    print('\n' + '='*70)
    print('STEP 6: TRAIN MULTI-OUTPUT REGRESSION MODEL')
    print('='*70)
    
    print('\n🤖 Training MultiOutputRegressor with RandomForest...')
    
    base_regressor = RandomForestRegressor(
        n_estimators=200,
        max_depth=20,
        min_samples_split=5,
        min_samples_leaf=2,
        n_jobs=-1,
        random_state=42
    )
    
    regressor_model = MultiOutputRegressor(base_regressor)
    regressor_model.fit(X_train_scaled, y_reg_train)
    
    print('✅ Regression model training completed')
    
    # Make predictions
    y_reg_pred_train = regressor_model.predict(X_train_scaled)
    y_reg_pred_test = regressor_model.predict(X_test_scaled)
    
    # =====================================================
    # STEP 7: TRAIN CLASSIFICATION MODEL
    # =====================================================
    print('\n' + '='*70)
    print('STEP 7: TRAIN MULTI-OUTPUT CLASSIFICATION MODEL')
    print('='*70)
    
    print('\n🤖 Training MultiOutputClassifier with RandomForest...')
    
    base_classifier = RandomForestClassifier(
        n_estimators=200,
        max_depth=20,
        min_samples_split=5,
        min_samples_leaf=2,
        n_jobs=-1,
        random_state=42
    )
    
    classifier_model = MultiOutputClassifier(base_classifier)
    classifier_model.fit(X_train_scaled, y_clf_train)
    
    print('✅ Classification model training completed')
    
    # Make predictions
    y_clf_pred_train = classifier_model.predict(X_train_scaled)
    y_clf_pred_test = classifier_model.predict(X_test_scaled)
    
    # =====================================================
    # STEP 8: EVALUATE REGRESSION MODEL
    # =====================================================
    print('\n' + '='*70)
    print('STEP 8: EVALUATE REGRESSION MODEL')
    print('='*70)
    
    print('\n📊 Training Set Performance:')
    print('-' * 70)
    train_r2_scores = []
    train_rmse_scores = []
    train_mae_scores = []
    
    for i, target_name in enumerate(REGRESSION_TARGETS):
        r2 = r2_score(y_reg_train[:, i], y_reg_pred_train[:, i])
        rmse = np.sqrt(mean_squared_error(y_reg_train[:, i], y_reg_pred_train[:, i]))
        mae = mean_absolute_error(y_reg_train[:, i], y_reg_pred_train[:, i])
        train_r2_scores.append(r2)
        train_rmse_scores.append(rmse)
        train_mae_scores.append(mae)
        print(f'{target_name:35s} | R² Score: {r2:7.4f} | RMSE: {rmse:10.4f} | MAE: {mae:10.4f}')
    
    print(f'\n📊 Testing Set Performance:')
    print('-' * 70)
    test_r2_scores = []
    test_rmse_scores = []
    test_mae_scores = []
    
    for i, target_name in enumerate(REGRESSION_TARGETS):
        r2 = r2_score(y_reg_test[:, i], y_reg_pred_test[:, i])
        rmse = np.sqrt(mean_squared_error(y_reg_test[:, i], y_reg_pred_test[:, i]))
        mae = mean_absolute_error(y_reg_test[:, i], y_reg_pred_test[:, i])
        test_r2_scores.append(r2)
        test_rmse_scores.append(rmse)
        test_mae_scores.append(mae)
        print(f'{target_name:35s} | R² Score: {r2:7.4f} | RMSE: {rmse:10.4f} | MAE: {mae:10.4f}')
    
    print(f'\n📈 Overall Regression Performance:')
    print(f'   Average Training R²: {np.mean(train_r2_scores):.4f}')
    print(f'   Average Testing R²: {np.mean(test_r2_scores):.4f}')
    print(f'   Average Testing RMSE: {np.mean(test_rmse_scores):.4f}')
    print(f'   Average Testing MAE: {np.mean(test_mae_scores):.4f}')
    
    # =====================================================
    # STEP 9: EVALUATE CLASSIFICATION MODEL
    # =====================================================
    print('\n' + '='*70)
    print('STEP 9: EVALUATE CLASSIFICATION MODEL')
    print('='*70)
    
    print('\n📊 Training Set Performance:')
    print('-' * 70)
    train_accuracy_scores = []
    
    for i, target_name in enumerate(CLASSIFICATION_TARGETS):
        accuracy = accuracy_score(y_clf_train[:, i], y_clf_pred_train[:, i])
        train_accuracy_scores.append(accuracy)
        print(f'{target_name:35s} | Accuracy: {accuracy*100:6.2f}%')
    
    print(f'\n📊 Testing Set Performance:')
    print('-' * 70)
    test_accuracy_scores = []
    
    for i, target_name in enumerate(CLASSIFICATION_TARGETS):
        accuracy = accuracy_score(y_clf_test[:, i], y_clf_pred_test[:, i])
        test_accuracy_scores.append(accuracy)
        print(f'{target_name:35s} | Accuracy: {accuracy*100:6.2f}%')
    
    print(f'\n📈 Overall Classification Performance:')
    print(f'   Average Training Accuracy: {np.mean(train_accuracy_scores)*100:.2f}%')
    print(f'   Average Testing Accuracy: {np.mean(test_accuracy_scores)*100:.2f}%')
    
    # =====================================================
    # STEP 10: FEATURE IMPORTANCE
    # =====================================================
    print('\n' + '='*70)
    print('STEP 10: FEATURE IMPORTANCE')
    print('='*70)
    
    print('\n📊 Feature Importance (Regression - Average across all targets):')
    print('-' * 70)
    
    # Calculate average feature importance across all regression outputs
    importance_list = []
    for estimator in regressor_model.estimators_:
        importance_list.append(estimator.feature_importances_)
    
    avg_importance = np.mean(importance_list, axis=0)
    
    for feat, imp in sorted(zip(INPUT_FEATURES, avg_importance), key=lambda x: x[1], reverse=True):
        print(f'{feat:35s}: {imp:.4f}')
    
    # =====================================================
    # STEP 11: SAVE MODELS
    # =====================================================
    print('\n' + '='*70)
    print('STEP 11: SAVE MODELS')
    print('='*70)
    
    joblib.dump(regressor_model, REGRESSOR_MODEL_FILE)
    print(f'✅ Regression model saved as {REGRESSOR_MODEL_FILE}')
    
    joblib.dump(classifier_model, CLASSIFIER_MODEL_FILE)
    print(f'✅ Classification model saved as {CLASSIFIER_MODEL_FILE}')
    
    joblib.dump(encoders, ENCODER_FILE)
    print(f'✅ Encoders saved as {ENCODER_FILE}')
    
    joblib.dump(scaler, SCALER_FILE)
    print(f'✅ Scaler saved as {SCALER_FILE}')
    
    # =====================================================
    # STEP 12: EXAMPLE PREDICTIONS
    # =====================================================
    print('\n' + '='*70)
    print('STEP 12: EXAMPLE PREDICTIONS')
    print('='*70)
    
    # Show sample predictions on test set
    num_samples = 5
    print(f'\n📋 Showing {num_samples} sample predictions on test set:\n')
    
    for sample_idx in range(min(num_samples, len(X_test))):
        print(f'--- Sample #{sample_idx + 1} ---')
        print('Input Features:')
        for feat, val in zip(INPUT_FEATURES, X_test.iloc[sample_idx]):
            print(f'   {feat}: {val:.4f}')
        
        print('\nPredicted Regression Outputs:')
        for i, target_name in enumerate(REGRESSION_TARGETS):
            actual = y_reg_test[sample_idx, i]
            predicted = y_reg_pred_test[sample_idx, i]
            error = abs(actual - predicted)
            print(f'   {target_name:35s}: Predicted: {predicted:10.4f} | Actual: {actual:10.4f} | Error: {error:10.4f}')
        
        print('\nPredicted Classification Outputs:')
        for i, target_name in enumerate(CLASSIFICATION_TARGETS):
            actual = y_clf_test[sample_idx, i]
            predicted = y_clf_pred_test[sample_idx, i]
            
            if target_name == 'risk_level':
                # Decode risk level
                actual_label = encoders['risk_level'].inverse_transform([int(actual)])[0]
                predicted_label = encoders['risk_level'].inverse_transform([int(predicted)])[0]
                print(f'   {target_name:35s}: Predicted: {predicted_label} ({int(predicted)}) | Actual: {actual_label} ({int(actual)})')
            else:
                print(f'   {target_name:35s}: Predicted: {int(predicted)} | Actual: {int(actual)}')
        
        print()
    
    # =====================================================
    # FINAL SUMMARY
    # =====================================================
    print('='*70)
    print('🎉 MODEL TRAINING COMPLETED SUCCESSFULLY!')
    print('='*70)
    print(f'\n📦 Models saved:')
    print(f'   • {REGRESSOR_MODEL_FILE}')
    print(f'   • {CLASSIFIER_MODEL_FILE}')
    print(f'   • {ENCODER_FILE}')
    print(f'   • {SCALER_FILE}')
    print(f'\n🎯 Total Predictions: {len(REGRESSION_TARGETS) + len(CLASSIFICATION_TARGETS)} outputs')
    print(f'   • Regression outputs: {len(REGRESSION_TARGETS)}')
    print(f'   • Classification outputs: {len(CLASSIFICATION_TARGETS)}')
    print(f'\n📊 Test Set Performance Summary:')
    print(f'   • Average Regression R²: {np.mean(test_r2_scores):.4f}')
    print(f'   • Average Classification Accuracy: {np.mean(test_accuracy_scores)*100:.2f}%')
    
else:
    print(f'❌ Dataset file not found: {DATASET_FILE}')
