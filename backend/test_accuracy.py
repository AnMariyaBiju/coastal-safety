import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, cross_val_score

# Load data
df = pd.read_csv('enhanced_coastal_safety_dataset.csv')
X = df[['wind_speed_mps', 'wave_height_m', 'rainfall_mm']]
y = df['risk_level_encoded']

# Remove rows with NaN values
valid_mask = X.notna().all(axis=1) & y.notna()
X = X[valid_mask]
y = y[valid_mask]

print(f'📊 Data cleaned: {len(y)} valid samples')

# Split data (80% train, 20% test)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Train model
model = RandomForestClassifier(n_estimators=100, random_state=42)
model.fit(X_train, y_train)

# Get accuracies
print('='*50)
print('🎯 ACCURACY SCORES')
print('='*50)
print(f'Training Accuracy: {model.score(X_train, y_train):.2%}')
print(f'Test Accuracy: {model.score(X_test, y_test):.2%}')

# Cross-validation
cv = cross_val_score(model, X, y, cv=5)
print(f'Cross-Val Accuracy: {cv.mean():.2%} (±{cv.std():.2%})')
print('='*50)