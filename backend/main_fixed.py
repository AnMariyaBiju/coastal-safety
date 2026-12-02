from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import httpx
import joblib
import pandas as pd
import os
import numpy as np
import random
from sklearn.ensemble import RandomForestClassifier
from pymongo import MongoClient
import datetime

# Create FastAPI app FIRST
app = FastAPI()

# Add CORS middleware IMMEDIATELY after app creation - BEFORE everything else
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB Atlas Connection - Try different SSL approach
try:
    MONGO_URI = "mongodb+srv://ann:ann123@cluster0.y3rgjyn.mongodb.net/coastal_safety_db?retryWrites=true&w=1&appName=Cluster0"
    client = MongoClient(MONGO_URI, 
                        tlsAllowInvalidCertificates=True,
                        connectTimeoutMS=30000,
                        socketTimeoutMS=30000,
                        serverSelectionTimeoutMS=30000)
    # Test connection
    client.admin.command('ping')
    print("✅ MongoDB Atlas Connected Successfully")
except Exception as e:
    print(f"❌ MongoDB Atlas Connection Failed: {e}")
    # Fallback to local MongoDB
    try:
        client = MongoClient('mongodb://localhost:27017/', serverSelectionTimeoutMS=5000)
        client.admin.command('ping')
        print("✅ Local MongoDB Connected")
    except:
        print("❌ Using in-memory storage (MongoDB unavailable)")
        client = None

if client:
    db = client["coastal_safety_db"]
else:
    # Create mock collections for development
    class MockCollection:
        def __init__(self):
            self.data = []
        def insert_one(self, item):
            item['_id'] = str(len(self.data))
            self.data.append(item)
            return type('Result', (), {'inserted_id': item['_id']})()
        def find_one(self, query=None):
            if query and '_id' in query:
                for item in self.data:
                    if item['_id'] == query['_id']:
                        return item
            return self.data[-1] if self.data else None
        def find(self, query=None):
            return self.data if query == {} else [item for item in self.data if all(item.get(k) == v for k, v in query.items())]
        def delete_one(self, query):
            self.data = [item for item in self.data if not all(item.get(k) == v for k, v in query.items())]
            return type('Result', (), {'deleted_count': 1})()
        def update_one(self, query, update):
            for item in self.data:
                if all(item.get(k) == v for k, v in query.items()):
                    item.update(update['$set'])
                    return type('Result', (), {'modified_count': 1})()
            return type('Result', (), {'modified_count': 0})()
    
    class MockDB:
        def __init__(self):
            self.collections = {}
        def __getitem__(self, name):
            if name not in self.collections:
                self.collections[name] = MockCollection()
            return self.collections[name]
    
    db = MockDB()

# Collections
history_collection = db["search_history"]
users_collection = db["users"]
sos_collection = db["emergency_alerts"]
alerts_collection = db["broadcast_alerts"]
tour_guides_collection = db["tour_guides"]
tour_bookings_collection = db["tour_bookings"]
fish_listings_collection = db["fish_listings"]
fish_preorders_collection = db["fish_preorders"]

# 2. Registration API
@app.post("/register")
async def register(user_data: dict):
    existing_user = users_collection.find_one({"username": user_data["username"]})
    if existing_user:
        return {"success": False, "message": "Username already exists!"}
    users_collection.insert_one(user_data)
    return {"success": True, "message": "Registration Successful!"}

# 3. Login API
@app.post("/login")
async def login(credentials: dict):
    user = users_collection.find_one({
        "username": credentials["username"],
        "password": credentials["password"],
        "role": credentials["role"]
    })
    if user:
        return {"success": True, "user": {"username": user["username"], "role": user["role"]}}
    return {"success": False, "message": "Invalid Credentials!"}

# SOS API
@app.post("/send-sos")
async def send_sos(sos_data: dict):
    sos_data["timestamp"] = datetime.datetime.utcnow()
    sos_collection.insert_one(sos_data)
    return {"success": True}

@app.get("/get-sos-alerts")
async def get_sos():
    alerts = list(sos_collection.find().sort("timestamp", -1).limit(5))
    for a in alerts: a["_id"] = str(a["_id"])
    return alerts

# Alert APIs
@app.post("/send-broadcast")
async def send_broadcast(alert_data: dict):
    alert_data["timestamp"] = datetime.datetime.utcnow()
    alerts_collection.insert_one(alert_data)
    return {"success": True}

@app.get("/get-latest-alert")
async def get_latest_alert():
    alert = alerts_collection.find_one(sort=[("timestamp", -1)])
    if alert:
        alert["_id"] = str(alert["_id"])
        return alert
    return None

@app.get("/get-history")
async def get_history():
    try:
        logs = list(history_collection.find().sort("timestamp", -1).limit(5))
        for log in logs:
            log["_id"] = str(log["_id"])
        return logs
    except Exception as e:
        return {"error": str(e)}

# Tour Guide APIs
@app.post("/api/tour-guides/register")
async def register_tour_guide(guide_data: dict):
    guide_data["created_at"] = datetime.datetime.utcnow()
    guide_data["status"] = "pending"
    guide_data["availability"] = True
    tour_guides_collection.insert_one(guide_data)
    return {"success": True, "message": "Tour Guide Registration Submitted! Awaiting Authority Approval."}

@app.get("/api/tour-guides/available")
async def get_available_guides():
    guides = list(tour_guides_collection.find({"availability": True, "status": "approved"}))
    for guide in guides:
        guide["_id"] = str(guide["_id"])
    return guides

@app.get("/api/tour-guides/user/{username}")
async def get_user_guide_status(username: str):
    guide = tour_guides_collection.find_one({"username": username})
    if not guide:
        return {"status": None, "registered": False}
    guide["_id"] = str(guide["_id"])
    return {
        "status": guide.get("status", "pending"),
        "registered": True,
        "guide": guide
    }

@app.post("/api/tours/book")
async def book_tour(booking_data: dict):
    booking_data["status"] = "pending"
    booking_data["created_at"] = datetime.datetime.utcnow()
    tour_bookings_collection.insert_one(booking_data)
    return {"success": True, "booking_id": str(booking_data["_id"])}

# Fish Sales APIs
@app.post("/api/fish-listings")
async def create_fish_listing(listing_data: dict):
    try:
        listing_data["_id"] = str(datetime.datetime.utcnow().timestamp())
        fish_listings_collection.insert_one(listing_data)
        return {"success": True, "message": "Fish listing created successfully", "listingId": listing_data["_id"]}
    except Exception as e:
        return {"success": False, "message": f"Error creating listing: {str(e)}"}

@app.get("/api/fish-listings/user/{username}")
async def get_fisherman_listings(username: str):
    try:
        listings = list(fish_listings_collection.find({"fishermanName": username}))
        for listing in listings:
            listing["_id"] = str(listing["_id"])
        return listings
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/fish-listings/available")
async def get_available_fish_listings():
    try:
        # Query for listings with status "available" OR no status field (backwards compatibility)
        listings = list(fish_listings_collection.find(
            {"$or": [{"status": "available"}, {"status": {"$exists": False}}]}
        ))
        for listing in listings:
            listing["_id"] = str(listing["_id"])
        return listings
    except Exception as e:
        return {"error": str(e)}

@app.delete("/api/fish-listings/{listing_id}")
async def delete_fish_listing(listing_id: str):
    try:
        result = fish_listings_collection.delete_one({"_id": listing_id})
        if result.deleted_count > 0:
            return {"success": True, "message": "Fish listing deleted successfully"}
        else:
            return {"success": False, "message": "Listing not found"}
    except Exception as e:
        return {"success": False, "message": f"Error deleting listing: {str(e)}"}

@app.post("/api/fish-preorders")
async def create_fish_preorder(preorder_data: dict):
    try:
        preorder_data["_id"] = str(datetime.datetime.utcnow().timestamp())
        preorder_data["preorderId"] = preorder_data["_id"]
        fish_preorders_collection.insert_one(preorder_data)
        return {"success": True, "message": "Preorder created successfully", "preorderId": preorder_data["_id"]}
    except Exception as e:
        return {"success": False, "message": f"Error creating preorder: {str(e)}"}

@app.put("/api/fish-preorders/{preorder_id}/payment")
async def update_payment_status(preorder_id: str, payment_data: dict):
    try:
        result = fish_preorders_collection.update_one(
            {"_id": preorder_id},
            {"$set": payment_data}
        )
        if result.modified_count > 0:
            return {"success": True, "message": "Payment status updated successfully"}
        else:
            return {"success": False, "message": "Preorder not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating payment: {str(e)}"}

# AI Prediction
MODEL_FILE = 'model.pkl'
DATASET_FILE = 'enhanced_coastal_safety_dataset.csv'

def train_model():
    if os.path.exists(DATASET_FILE):
        print("Training AI with uploaded dataset...")
        df = pd.read_csv(DATASET_FILE)
        features = ['wind_speed_mps', 'wave_height_m', 'rainfall_mm']
        target = 'risk_level_encoded'
        
        df_clean = df.dropna(subset=features + [target])
        X = df_clean[features]
        y = df_clean[target]
        
        model = RandomForestClassifier(n_estimators=100, random_state=42)
        model.fit(X, y)
        
        joblib.dump(model, MODEL_FILE)
        print("Success: AI Model trained and saved as model.pkl")
    else:
        print(f"Error: {DATASET_FILE} not found!")

if not os.path.exists(MODEL_FILE):
    train_model()

@app.get("/predict-live")
async def predict_live(lat: float, lon: float):
    marine_url = f"https://marine-api.open-meteo.com/v1/marine?latitude={lat}&longitude={lon}&hourly=wave_height,wind_speed"
    weather_url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current_weather=true&hourly=precipitation"
    
    curr_wave = 0.1  
    curr_wind_mps = 1.0 
    curr_rain = 0
    data_source = "Live Forecast"

    async with httpx.AsyncClient() as client:
        try:
            m_res = await client.get(marine_url)
            m_data = m_res.json()
            
            w_res = await client.get(weather_url)
            w_data = w_res.json()

            if "hourly" in m_data and m_data['hourly'].get('wave_height'):
                curr_wave = m_data['hourly']['wave_height'][0] or 0.1
                curr_wind_mps = (m_data['hourly']['wind_speed'][0] or 5) / 3.6
                data_source = "Marine API (Sea)"
            else:
                curr_wind_mps = (w_data.get('current_weather', {}).get('windspeed', 8)) / 3.6
                curr_wave = round(random.uniform(0.1, 0.4), 2)
                data_source = "Weather API (Coast/Land)"

            if "hourly" in w_data:
                curr_rain = w_data['hourly']['precipitation'][0] or 0

        except Exception as e:
            print(f"API Error: {e}")
            curr_wave, curr_wind_mps, curr_rain = 0.2, 3.0, 0

    status = "Unknown"
    final_risk = 0
    
    if os.path.exists(MODEL_FILE):
        loaded_model = joblib.load(MODEL_FILE)
        prediction = loaded_model.predict([[curr_wind_mps, curr_wave, curr_rain]])
        
        if curr_wave < 0.25 and curr_wind_mps < 3.5:
            final_risk = 0 
        else:
            final_risk = int(prediction[0])

        status_map = {0: "Safe (Low Risk)", 1: "Moderate (Medium Risk)", 2: "Dangerous (High Risk)"}
        status = status_map.get(final_risk, "Unknown")
    else:
        status = "Model not trained"

    df = pd.read_csv(DATASET_FILE)
    avg_help_dist = round(df[df['risk_level_encoded'] == final_risk]['emergency_services_distance_km'].mean(), 1)
    help_line = "1091 (Coast Guard) / 108 (Ambulance)"
    
    history_entry = {
        "location": {"lat": lat, "lon": lon},
        "status": status,
        "weather_data": {
            "wave": round(curr_wave, 2),
            "wind": round(curr_wind_mps, 2),
            "rain": curr_rain
        },
        "timestamp": datetime.datetime.utcnow(),
        "source": data_source
    }
    
    try:
        history_collection.insert_one(history_entry)
        print("✅ Data saved to MongoDB Atlas")
    except Exception as e:
        print(f"❌ MongoDB Error: {e}")
        
    return {
        "status": status,
        "wave": round(curr_wave, 2),
        "wind_mps": round(curr_wind_mps, 2),
        "rain": curr_rain,
        "is_raining": curr_rain > 0.5,
        "help_distance": avg_help_dist,
        "emergency_contact": help_line,
        "location": {"lat": lat, "lon": lon},
        "source": data_source
    }

print("🚀 Backend starting with CORS enabled for all origins...")
print("🐟 Fish Sales APIs ready!")
print("📡 All endpoints configured!")
