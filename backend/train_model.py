import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
import os
import numpy as np

print('🚀 Starting Smart AI Model Training...')

DATASET_FILE = 'enhanced_coastal_safety_dataset.csv'
MODEL_FILE = 'model.pkl'
ENCODER_FILE = 'location_encoder.pkl'

if os.path.exists(DATASET_FILE):
    print(f'📊 Loading Dataset: {DATASET_FILE}')
    df = pd.read_csv(DATASET_FILE)
    
   
    features = ['wind_speed_mps', 'wave_height_m', 'rainfall_mm', 'location_encoded']
    target = 'risk_level_encoded'
    
    # Clean data
    df_clean = df.dropna(subset=features + [target])
    
    X = df_clean[features]
    y = df_clean[target]
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    print(f'🤖 Training on {len(X_train)} historical records...')
    # 1. Train RandomForest on dataset
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)
    
    # Save the model
    joblib.dump(model, MODEL_FILE)
    # 2. Create location encoder from unique location values
    location_map = df_clean[['location', 'location_encoded']].drop_duplicates().set_index('location')['location_encoded'].to_dict()
    joblib.dump(location_map, ENCODER_FILE)
     
# 3. Save both as pickle files
    print(f'✅ Model saved: {MODEL_FILE}')
    print(f'✅ Location Map saved: {ENCODER_FILE}')
    
    # Performance
    acc = model.score(X_test, y_test)
    print(f'📈 Accuracy: {acc*100:.2f}%')
    
    print('='*40)
    print('AI TRAINING COMPLETE')
    print('='*40)
else:
    print(f'❌ Error: {DATASET_FILE} not found.')
