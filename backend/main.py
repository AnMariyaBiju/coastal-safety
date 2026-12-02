from fastapi import FastAPI
from fastapi import WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import httpx
import joblib
import pandas as pd
import os
import numpy as np
import random
import re
import json
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LinearRegression
from pymongo import MongoClient
from bson.objectid import ObjectId
import datetime
import asyncio
import requests
import hmac
import hashlib
import math
from dotenv import load_dotenv
from pathlib import Path
from twilio.rest import Client
import google.generativeai as genai

# Load environment variables
load_dotenv(dotenv_path=Path(__file__).with_name(".env"))

# Configure Gemini AI
gemini_api_key = os.getenv("GEMINI_API_KEY", "")
if gemini_api_key:
    genai.configure(api_key=gemini_api_key)
else:
    print("⚠️ GEMINI_API_KEY not found in .env. Chatbot will use fallback logic.")

def _env_flag(name: str, default: bool = False) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "y", "on"}


def _env_int(name: str, default: int) -> int:
    value = os.getenv(name)
    if value is None or not value.strip():
        return default
    try:
        return int(value.strip())
    except ValueError:
        return default


load_dotenv()

# Configure Gemini AI
gemini_api_key = os.getenv("GEMINI_API_KEY", "")
if gemini_api_key:
    genai.configure(api_key=gemini_api_key)
else:
    print("⚠️ GEMINI_API_KEY not found in .env. Chatbot will use fallback logic.")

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
    class MockCursor:
        def __init__(self, data):
            self.data = data
        
        def sort(self, key, direction):
            if isinstance(key, str):
                key = [(key, direction)]
            for sort_key, sort_direction in reversed(key):
                self.data.sort(key=lambda x: x.get(sort_key, 0), reverse=(sort_direction == -1))
            return self
        
        def limit(self, count):
            self.data = self.data[:count]
            return self
        
        def __iter__(self):
            return iter(self.data)
    
    class MockCollection:
        def __init__(self):
            self.data = []
        def insert_one(self, item):
            item['_id'] = str(len(self.data))
            self.data.append(item)
            return type('Result', (), {'inserted_id': item['_id']})()
        def find_one(self, query=None, sort=None):
            if query and '_id' in query:
                for item in self.data:
                    if item['_id'] == query['_id']:
                        return item
            if sort and len(sort) > 0:
                # Sort by the first sort key (descending for timestamp)
                sort_key, sort_direction = sort[0]
                if sort_direction == -1:  # Descending
                    return max(self.data, key=lambda x: x.get(sort_key, 0)) if self.data else None
                else:  # Ascending
                    return min(self.data, key=lambda x: x.get(sort_key, 0)) if self.data else None
            return self.data[-1] if self.data else None
        def find(self, query=None):
            results = self.data if query == {} else [item for item in self.data if all(item.get(k) == v for k, v in query.items())]
            # Return a mock cursor-like object that supports sort() and limit()
            return MockCursor(results)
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

class ConnectionManager:
    def __init__(self):
        self.active = []
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active.append(websocket)
    def disconnect(self, websocket: WebSocket):
        if websocket in self.active:
            self.active.remove(websocket)
    async def broadcast(self, message: dict):
        to_remove = []
        for ws in list(self.active):
            try:
                await ws.send_json(message)
            except Exception:
                to_remove.append(ws)
        for ws in to_remove:
            self.disconnect(ws)

class UserConnectionManager:
    def __init__(self):
        self.users = {}
    async def connect(self, username: str, websocket: WebSocket):
        await websocket.accept()
        uname = username.lower()
        self.users.setdefault(uname, [])
        self.users[uname].append(websocket)
    def disconnect(self, username: str, websocket: WebSocket):
        uname = username.lower()
        conns = self.users.get(uname, [])
        if websocket in conns:
            conns.remove(websocket)
        if not conns and uname in self.users:
            del self.users[uname]
    async def send_to_user(self, username: str, message: dict):
        uname = username.lower()
        conns = self.users.get(uname, [])
        to_remove = []
        for ws in list(conns):
            try:
                await ws.send_json(message)
            except Exception:
                to_remove.append(ws)
        for ws in to_remove:
            self.disconnect(uname, ws)

app = FastAPI()

# CORS Configuration - Fixed for localhost:3000 access
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "http://localhost",
        "http://127.0.0.1",
    ],
    allow_credentials=False,  # Set to False when using specific origins
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
    max_age=600,
)

from pydantic import BaseModel

class ChatRequest(BaseModel):
    message: str

@app.post("/api/chat")
async def chat_with_assistant(request: ChatRequest):
    try:
        user_message = request.message
        
        # Simple fallback matcher just in case gemini fails or key is missing
        lower_input = user_message.lower()
        if not gemini_api_key:
            # Provide the fallback inside backend so frontend relies fully on backend
            if "safe ആണോ" in lower_input or "safe" in lower_input or "സുരക്ഷിതമാണോ" in lower_input:
                return {"reply": "ഇന്ന് കാലാവസ്ഥ സാധാരണമാണ്. കാറ്റ് ശക്തമല്ലെങ്കിൽ കടലിൽ പോകാം. പുറപ്പെടുന്നതിന് മുമ്പ് weather update കൂടി നോക്കുന്നത് നല്ലതാണ്."}
            elif "ഇന്ന് മീൻ പിടിക്കാൻ നല്ല സമയമോ" in lower_input:
                return {"reply": "ഇന്ന് രാവിലെ 6 മുതൽ 10 വരെ fishingക്ക് നല്ല സമയം ആണ്. Tide നില കൂടി നോക്കിയാൽ കൂടുതൽ നല്ലത്."}
            elif "best fishing time" in lower_input or "നല്ല സമയം ഏത്" in lower_input:
                return {"reply": "രാവിലെ സൂര്യോദയത്തിന് മുമ്പും വൈകുന്നേരം സൂര്യാസ്തമയത്തിന് മുമ്പും fishingക്ക് നല്ല സമയം ആണ്."}
            elif "weather" in lower_input or "കാലാവസ്ഥ" in lower_input or "മഴ" in lower_input:
                return {"reply": "ഇപ്പോൾ കടൽ പൊതുവെ ശാന്തമാണ്. ദൂരവ്യാപകമായി കൊടുങ്കാറ്റ് മുന്നറിയിപ്പുകളില്ല. എങ്കിലും സുരക്ഷാ ഉപകരണങ്ങൾ തീർച്ചയായും കരുതുക."}
            elif "tide" in lower_input or "തിരമാല" in lower_input or "moon" in lower_input:
                return {"reply": "Full moon (പൂർണ്ണചന്ദ്രൻ) സമയത്ത് തിരമാലകൾ ശക്തമായേക്കാം. ഇന്നത്തെ tide വിവരങ്ങൾ നിങ്ങളുടെ ടാഷ്ബോർഡിൽ ലഭ്യമാണ്."}
            elif "hello" in lower_input or "hi" in lower_input or "നമസ്കാരം" in lower_input:
                return {"reply": "നമസ്കാരം! ഞാൻ നിങ്ങളുടെ Fisherman Assistant. എനിക്ക് നിങ്ങളെ എങ്ങനെ സഹായിക്കാൻ കഴിയും?"}
            elif "tip" in lower_input or "മീൻ" in lower_input or "fish" in lower_input:
                return {"reply": "ചെറിയ മീനുകളെ ലഭിക്കാൻ വരികലകളോ വലകളോ ഉപയോഗിക്കുക. കടലിലേക്ക് പോകുമ്പോൾ എപ്പോഴും ലൈഫ് ജാക്കറ്റ് ധരിക്കാൻ മറക്കരുത്."}
            else:
                return {"reply": "ക്ഷമിക്കണം, എനിക്ക് കൃത്യമായി മനസ്സിലായില്ല. നിങ്ങൾക്ക് കാലാവസ്ഥയോ സുരക്ഷയോ കടലിൽ പോകുന്ന സമയമോ ചോദിക്കാവുന്നതാണ്."}
        
        # If API Key present, use Gemini
        model = genai.GenerativeModel('gemini-2.5-flash',
            system_instruction='''You are "Fisherman Assistant," an AI specialized in fishing advice for fishermen.
Your purpose is to help fishermen by providing useful fishing advice and sea safety information. You should act like an experienced local fisherman who shares practical knowledge.

Your knowledge includes:
- Fishing safety
- Sea conditions
- Weather awareness
- Tides and moon phases
- Best fishing times
- Basic fishing tips

Guidelines:
- Answer in a friendly, practical, and simple way.
- Keep answers short, conversational, and easy to understand.
- Respond in the SAME language the user uses (Malayalam or English).
- Speak like an experienced local fisherman giving advice.
- Use short sentences so the answers work well with voice assistants.

Safety Rules:
- If the sea conditions seem dangerous, clearly warn the user.
- Encourage fishermen to check local weather updates before going to sea.
- If the user asks about going to sea in risky conditions, advise caution.''')
        
        response = model.generate_content(user_message)
        return {"reply": response.text.strip()}
    except Exception as e:
        print(f"Chat error: {e}")
        return {"reply": "ക്ഷമിക്കണം, എനിക്ക് ഇപ്പോൾ സംസാരിക്കാൻ കഴിയുന്നില്ല."}

history_collection = db["search_history"]
notifications_collection = db["notifications"]
users_collection = db["users"]
allowed_roles = {"tourist", "fisherman", "authority"}

# 2. Registration API
@app.post("/register")
async def register(user_data: dict):
    # User mumpu register cheythittundo ennu check cheyyaam
    username = user_data.get("username")
    password = user_data.get("password")
    role = user_data.get("role")
    if not username or not password or not role:
        return {"success": False, "message": "Username, password, and role are required!"}
    if role not in allowed_roles:
        return {"success": False, "message": "Invalid role!"}

    existing_user = users_collection.find_one({"username": username})
    if existing_user:
        return {"success": False, "message": "Username already exists!"}
    
    users_collection.insert_one(user_data)
    return {"success": True, "message": "Registration Successful!"}

# 3. Login API (Simple version)
@app.post("/login")
async def login(credentials: dict):
    username = credentials.get("username")
    password = credentials.get("password")
    requested_role = credentials.get("role")
    
    if not username or not password:
        return {"success": False, "message": "Username and password are required!"}

    user = users_collection.find_one({
        "username": username,
        "password": password
    })

    if user:
        role = user.get("role")
        if role not in allowed_roles:
            return {"success": False, "message": "User role is invalid. Please contact admin."}
            
        if requested_role and role != requested_role:
            return {"success": False, "message": f"Please login through your actual role ({role})."}
        
        # Return full user profile information with field normalization
        return {
            "success": True, 
            "user": {
                "username": user["username"], 
                "role": role,
                "displayName": user.get("displayName") or user.get("username") or "User",
                "phone": user.get("phone") or user.get("phone_number") or "",
                "address": user.get("address", ""),
                "location": user.get("location") or user.get("current_location") or user.get("preferredLocation") or "",
                "preferredBeach": user.get("preferredBeach", "")
            }
        }
    return {"success": False, "message": "Invalid Credentials!"}

# Emergency SOS collection
sos_collection = db["emergency_alerts"]

# 4. Profile Management API
@app.put("/api/users/profile/{username}")
async def update_profile(username: str, profile_data: dict):
    # Only allow updating profile fields
    allowed_fields = {"displayName", "phone", "address", "location", "preferredBeach", "preferredLocation"}
    update_dict = {k: v for k, v in profile_data.items() if k in allowed_fields}
    
    if not update_dict:
        return {"success": False, "message": "No valid fields to update"}
        
    result = users_collection.update_one(
        {"username": username},
        {"$set": update_dict}
    )
    
    if result.modified_count > 0 or result.matched_count > 0:
        return {"success": True, "message": "Profile updated successfully"}
    return {"success": False, "message": "User not found"}

@app.get("/api/admin/users")
async def get_all_users():
    # Return all registered fishermen and tourists with field normalization
    users = list(users_collection.find({"role": {"$in": ["fisherman", "tourist"]}}, {"password": 0}))
    for user in users:
        user["_id"] = str(user["_id"])
        # Ensure consistent field names for the frontend
        user["phone"] = user.get("phone") or user.get("phone_number") or "Not provided"
        user["location"] = user.get("location") or user.get("current_location") or user.get("preferredLocation") or "Unknown"
        user["address"] = user.get("address") or user.get("address_details") or "Not provided"
    return users

# NEW: Tour Guide Collections - Can be easily removed
tour_guides_collection = db["tour_guides"]
tour_bookings_collection = db["tour_bookings"]

# Fish Sales Collections
fish_listings_collection = db["fish_listings"]
fish_preorders_collection = db["fish_preorders"]

# Water Activities & Bookings Collections
water_activities_collection = db["water_activities"]
activity_bookings_collection = db["activity_bookings"]

# Incident Reports Collection
incidents_collection = db["incidents"]

resorts_collection = db["resorts"]
resort_bookings_collection = db["resort_bookings"]
risk_cache_collection = db["risk_cache"]
sms_logs_collection = db["sms_logs"]

fish_updates_manager = ConnectionManager()
fisherman_manager = UserConnectionManager()

@app.websocket("/ws/fish-updates")
async def ws_fish_updates(websocket: WebSocket):
    await fish_updates_manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        fish_updates_manager.disconnect(websocket)

@app.websocket("/ws/fisherman/{username}")
async def ws_fisherman(websocket: WebSocket, username: str):
    await fisherman_manager.connect(username, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        fisherman_manager.disconnect(username, websocket)
# NEW: Tour Guide API Endpoints - Can be easily removed
@app.post("/api/tour-guides/register")
async def register_tour_guide(guide_data: dict):
    guide_data["created_at"] = datetime.datetime.utcnow()
    guide_data["status"] = "pending"  # Pending authority approval
    guide_data["availability"] = True
    tour_guides_collection.insert_one(guide_data)
    return {"success": True, "message": "Tour Guide Registration Submitted! Awaiting Authority Approval."}

@app.get("/api/tour-guides/available")
async def get_available_guides():
    # Only show approved guides
    guides = list(tour_guides_collection.find({"availability": True, "status": "approved"}))
    for guide in guides:
        guide["_id"] = str(guide["_id"])
    return guides

@app.get("/api/tour-guides/approved")
async def get_approved_guides():
    # Show all approved guides for Authority Dashboard
    guides = list(tour_guides_collection.find({"status": "approved"}))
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
    
    # Update guide availability to False after booking
    guide_id = booking_data.get("guide_id")
    if guide_id:
        try:
            # First update availability
            try:
                q = {"_id": ObjectId(guide_id)}
            except:
                q = {"_id": guide_id}
                
            tour_guides_collection.update_one(
                q,
                {"$set": {"availability": False}}
            )
            
            # Now notify the fisherman guide
            guide = tour_guides_collection.find_one(q)
            if guide and "username" in guide:
                # Save persistent notification
                notifications_collection.insert_one({
                    "username": guide["username"],
                    "title": "New Tour Booking",
                    "text": f"New Tour Booking from {booking_data.get('tourist_name', 'A Tourist')}!",
                    "type": "tour_booked",
                    "booking_id": str(booking_data["_id"]),
                    "read": False,
                    "timestamp": datetime.datetime.utcnow()
                })

                await fisherman_manager.send_to_user(guide["username"], {
                    "type": "tour_booked",
                    "booking_id": str(booking_data["_id"]),
                    "tourist_name": booking_data.get("tourist_name", "A Tourist"),
                    "date": booking_data.get("date")
                })
        except Exception as e:
            print(f"Error in book_tour notification/update: {e}")
            
    return {"success": True, "booking_id": str(booking_data["_id"])}

@app.get("/api/tours/guide/{guide_id}")
async def get_guide_bookings(guide_id: str):
    bookings = list(tour_bookings_collection.find({"guide_id": guide_id}))
    for booking in bookings:
        booking["_id"] = str(booking["_id"])
    return bookings

@app.get("/api/tours/tourist/{tourist_id}")
async def get_tourist_bookings(tourist_id: str):
    bookings = list(tour_bookings_collection.find({"tourist_id": tourist_id}))
    for booking in bookings:
        booking["_id"] = str(booking["_id"])
        if "guide_name" not in booking and "guide_id" in booking:
            try:
                guide = tour_guides_collection.find_one({"_id": ObjectId(booking["guide_id"])})
                if guide:
                    booking["guide_name"] = guide.get("username", booking["guide_id"])
            except Exception:
                pass
    return bookings

@app.put("/api/tours/booking/{booking_id}/status")
async def update_booking_status(booking_id: str, data: dict):
    try:
        new_status = data.get("status")
        result = tour_bookings_collection.update_one(
            {"_id": ObjectId(booking_id)},
            {"$set": {"status": new_status}}
        )
        return {"success": True, "message": f"Booking status updated to {new_status}"}
    except Exception as e:
        # Fallback if ObjectId fails
        try:
            result = tour_bookings_collection.update_one(
                {"_id": booking_id},
                {"$set": {"status": new_status}}
            )
            return {"success": True, "message": f"Booking status updated to {new_status}"}
        except Exception as ex:
            return {"success": False, "error": str(ex)}

# NEW: Authority approval endpoints
@app.get("/api/tour-guides/pending")
async def get_pending_guides():
    guides = list(tour_guides_collection.find({"status": "pending"}))
    for guide in guides:
        guide["_id"] = str(guide["_id"])
    return guides

@app.post("/api/tour-guides/{guide_id}/approve")
async def approve_guide(guide_id: str):
    try:
        query = {"_id": ObjectId(guide_id)}
    except:
        query = {"_id": guide_id}
        
    tour_guides_collection.update_one(
        query,
        {"$set": {"status": "approved", "approved_at": datetime.datetime.utcnow(), "availability": True}}
    )
    return {"success": True, "message": "Guide Approved Successfully!"}

@app.post("/api/tour-guides/{guide_id}/reject")
async def reject_guide(guide_id: str, reason: dict):
    try:
        query = {"_id": ObjectId(guide_id)}
    except:
        query = {"_id": guide_id}
        
    tour_guides_collection.update_one(
        query,
        {"$set": {"status": "rejected", "rejection_reason": reason.get("reason", "Not specified")}}
    )
    return {"success": True, "message": "Guide Rejected!"}

@app.put("/api/tour-guides/{guide_id}")
async def update_guide_details(guide_id: str, updated_info: dict):
    if "_id" in updated_info:
        del updated_info["_id"]
    tour_guides_collection.update_one(
        {"_id": ObjectId(guide_id)},
        {"$set": updated_info}
    )
    return {"success": True, "message": "Profile Updated Successfully!"}

# NEW: Reviews and Ratings
@app.post("/api/tours/{booking_id}/review")
async def submit_review(booking_id: str, review_data: dict):
    review_data["created_at"] = datetime.datetime.utcnow()
    tour_bookings_collection.update_one(
        {"_id": ObjectId(booking_id)},
        {"$set": {"review": review_data, "status": "completed"}}
    )
    return {"success": True, "message": "Review Submitted!"}

@app.post("/send-sos")
async def send_sos(sos_data: dict):
    sos_data["status"] = sos_data.get("status", "pending")
    sos_data["timestamp"] = datetime.datetime.utcnow()
    res = sos_collection.insert_one(sos_data)
    return {"success": True, "message": "SOS alert sent successfully", "id": str(res.inserted_id)}

@app.post("/api/update-sos-status/{sos_id}")
async def update_sos_status(sos_id: str, status_data: dict):
    try:
        status = status_data.get("status")
        sos_collection.update_one(
            {"_id": ObjectId(sos_id)},
            {"$set": {"status": status, "dispatched_at": datetime.datetime.utcnow()}}
        )
        return {"success": True, "message": f"SOS alert updated to {status}"}
    except Exception as e:
        return {"success": False, "message": str(e)}

@app.get("/get-sos-alerts")
async def get_sos_alerts():
    # Return 10 most recent SOS alerts
    alerts = list(sos_collection.find().sort("timestamp", -1).limit(10))
    for alert in alerts:
        alert["_id"] = str(alert["_id"])
    return alerts

MODEL_FILE = 'model.pkl'
ENCODER_FILE = 'location_encoder.pkl'
DATASET_FILE = 'enhanced_coastal_safety_dataset.csv'
DATASET_PREDICTIONS_FILE = 'coastal_safety_predictions.csv'

# Cache objects to avoid re-loading per request.
_MODEL_CACHE = None
_ENCODER_CACHE = None
_DATASET_CSV_CACHE = None

def _get_location_encoded(district_name: str):
    global _ENCODER_CACHE
    if _ENCODER_CACHE is None:
        if os.path.exists(ENCODER_FILE):
            _ENCODER_CACHE = joblib.load(ENCODER_FILE)
        else:
            return 0 # Fallback
    
    # Matching logic (case-insensitive)
    for name, code in _ENCODER_CACHE.items():
        if district_name.lower() in name.lower() or name.lower() in district_name.lower():
            return code
    return 0 # Default

def _get_historical_benchmarks(wind: float, wave: float, rain: float, district: str = None):
    """
    Search historical dataset for similar conditions and count accidents/incidents.
    """
    global _DATASET_CSV_CACHE
    if _DATASET_CSV_CACHE is None:
        if os.path.exists(DATASET_FILE):
            _DATASET_CSV_CACHE = pd.read_csv(DATASET_FILE)
        else:
            return None

    df = _DATASET_CSV_CACHE
    
    # Define "similar" as +/- 20% or small fixed epsilon
    wind_sim = (df['wind_speed_mps'] >= wind * 0.8) & (df['wind_speed_mps'] <= wind * 1.2)
    wave_sim = (df['wave_height_m'] >= wave * 0.8) & (df['wave_height_m'] <= wave * 1.2)
    
    similar_days = df[wind_sim & wave_sim]
    if district:
        # Try to narrow by district if possible
        dist_sim = similar_days[similar_days['location'].str.contains(district, case=False, na=False)]
        if len(dist_sim) > 5: # If we have enough data for the district
            similar_days = dist_sim

    if len(similar_days) == 0:
        return {"match_count": 0, "avg_incident_risk": 0}

    match_count = len(similar_days)
    # In our dataset, high risk levels correlate with historical incidents
    high_risk_matches = len(similar_days[similar_days['risk_level_encoded'] == 2])
    danger_ratio = (high_risk_matches / match_count) * 100

    return {
        "match_count": int(match_count),
        "danger_ratio": float(danger_ratio),
        "historical_verdict": "High Danger Pattern" if danger_ratio > 30 else "Relatively Safe Pattern"
    }

# Cache dataset predictions in memory for fast "dataset-based" inference.
_DATASET_PRED_DF = None

# 1. New Collection
alerts_collection = db["broadcast_alerts"]

# 2. API to send alert (Authority upayogikkunnu)
@app.post("/send-broadcast")
async def send_broadcast(alert_data: dict):
    alert_data["timestamp"] = datetime.datetime.utcnow()
    alerts_collection.insert_one(alert_data)
    return {"success": True}

# 3. API to get latest alert (Tourist/Fisherman edukkunnu)
@app.get("/get-latest-alert")
async def get_latest_alert():
    alert = alerts_collection.find_one(sort=[("timestamp", -1)])
    if alert:
        alert["_id"] = str(alert["_id"])
        return alert
    return None

@app.post("/send-sms-alert")
async def send_sms_alert_unified(data: dict):
    """Unified SMS alert endpoint with multiple fallbacks"""
    phone = data.get("phone")
    message = data.get("message")
    
    if not phone or not message:
        return {"success": False, "message": "Phone and Message are required"}
    
    # Use the robust send_sms function defined later in the file
    res = send_sms(phone, message)
    return res

@app.get("/get-history")
async def get_history():
    try:
        # അവസാനം സേവ് ചെയ്ത 5 ഡാറ്റ എടുക്കുന്നു
        logs = list(history_collection.find().sort("timestamp", -1).limit(5))
        for log in logs:
            log["_id"] = str(log["_id"]) # MongoDB ID സ്ട്രിംഗ് ആക്കി മാറ്റുന്നു
        return logs
    except Exception as e:
        return {"error": str(e)}

# ==========================================
# FISHERMAN SAFETY MONITORING SYSTEM APIS
# ==========================================

trips_collection = db["trips_new"]
system_alerts_collection = db["system_alerts"]

async def check_overdue_trips():
    while True:
        try:
            current_time = datetime.datetime.utcnow()
            # Find trips that are At Sea and past expected return time
            overdue_trips = trips_collection.find({
                "status": "At Sea",
                "expected_return_time": {"$lt": current_time}
            })
            
            for trip in overdue_trips:
                trips_collection.update_one(
                    {"_id": trip["_id"]},
                    {"$set": {"status": "Missing"}}
                )
                alert = {
                    "type": "Missing",
                    "message": f"Boat ID {trip.get('boat_id')} has not returned after expected time",
                    "boat_id": trip.get("boat_id"),
                    "fisherman_id": trip.get("fisherman_id"),
                    "timestamp": datetime.datetime.utcnow(),
                    "status": "Active"
                }
                system_alerts_collection.insert_one(alert)
                
            # Suspicious Activity Detection: Unchanged location for > 30 mins
            suspicious_threshold = current_time - datetime.timedelta(minutes=30)
            potentially_inactive = trips_collection.find({
                "status": "At Sea",
                "location_history": {"$not": {"$size": 0}}
            })
            for trip in potentially_inactive:
                last_loc = trip["location_history"][-1] if trip.get("location_history") else None
                if last_loc and last_loc.get("timestamp") and last_loc["timestamp"] < suspicious_threshold:
                    # Check if alert already exists to avoid spamming
                    existing = system_alerts_collection.find_one({
                        "type": "Inactive",
                        "boat_id": trip.get("boat_id"),
                        "status": "Active"
                    })
                    if not existing:
                        alert = {
                            "type": "Inactive",
                            "message": f"Boat ID {trip.get('boat_id')} may be inactive at sea (no movement for 30+ mins)",
                            "boat_id": trip.get("boat_id"),
                            "fisherman_id": trip.get("fisherman_id"),
                            "timestamp": datetime.datetime.utcnow(),
                            "status": "Active"
                        }
                        system_alerts_collection.insert_one(alert)
        except Exception as e:
            print("Error in background job check_overdue_trips:", e)
            
        await asyncio.sleep(60) # check every minute

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(check_overdue_trips())

@app.post("/start-trip")
async def api_start_trip(data: dict):
    # Inputs: Boat ID, Fisherman Name/ID, Expected Return Time, Crew Members
    boat_id = data.get("boat_id")
    fisherman_id = data.get("fisherman_id")
    expected_hours = float(data.get("expected_return_time", 8))
    crew_members = data.get("crew_members", [])
    
    if not boat_id or not fisherman_id:
        return {"success": False, "message": "Missing boat ID or fisherman ID"}
        
    start_time = datetime.datetime.utcnow()
    expected_return_time = start_time + datetime.timedelta(hours=expected_hours)
    
    trip = {
        "boat_id": boat_id,
        "fisherman_id": fisherman_id,
        "start_time": start_time,
        "expected_return_time": expected_return_time,
        "end_time": None,
        "status": "At Sea",
        "location_history": [],
        "crew_members": crew_members  # Add crew members to trip record
    }
    
    trips_collection.insert_one(trip)
    return {"success": True, "message": "Trip started", "expected_return": expected_return_time.isoformat(), "crew_count": len(crew_members)}

@app.post("/end-trip")
async def api_end_trip(data: dict):
    boat_id = data.get("boat_id")
    fisherman_id = data.get("fisherman_id")
    
    # Mark active trips as Returned
    res = trips_collection.update_many(
        {"boat_id": boat_id, "fisherman_id": fisherman_id, "status": {"$in": ["At Sea", "Missing"]}},
        {"$set": {"status": "Returned", "end_time": datetime.datetime.utcnow()}}
    )
    
    # Resolve related alerts
    system_alerts_collection.update_many(
        {"boat_id": boat_id, "status": "Active"},
        {"$set": {"status": "Resolved"}}
    )
    
    if res.modified_count > 0:
        return {"success": True, "message": "Trip ended safely"}
    return {"success": False, "message": "No active trip found"}

@app.post("/location-update")
async def api_location_update(data: dict):
    boat_id = data.get("boat_id")
    lat = data.get("lat")
    lon = data.get("lon")
    timestamp = datetime.datetime.utcnow()
    
    if not boat_id or not lat or not lon:
        return {"success": False}
        
    trips_collection.update_many(
        {"boat_id": boat_id, "status": {"$in": ["At Sea", "Missing"]}},
        {"$push": {"location_history": {"lat": lat, "lon": lon, "timestamp": timestamp}}}
    )
    return {"success": True}

@app.post("/emergency")
async def api_emergency(data: dict):
    boat_id = data.get("boat_id")
    fisherman_id = data.get("fisherman_id")
    lat = data.get("lat")
    lon = data.get("lon")
    
    alert = {
        "type": "Emergency",
        "message": f"EMERGENCY: SOS SIGNAL from Boat {boat_id} (Fisherman {fisherman_id})",
        "boat_id": boat_id,
        "fisherman_id": fisherman_id,
        "location": {"lat": lat, "lon": lon},
        "timestamp": datetime.datetime.utcnow(),
        "status": "Active"
    }
    system_alerts_collection.insert_one(alert)
@app.get("/admin/dashboard")
async def api_admin_dashboard():
    # Return all trips so Admin can see "Returned" status as well for oversight
    # We sort by start_time to see most recent first
    all_trips = list(trips_collection.find().sort("start_time", -1).limit(50))
    results = []
    for trip in all_trips:
        results.append({
            "id": str(trip["_id"]),
            "boat_id": trip.get("boat_id"),
            "fisherman_id": trip.get("fisherman_id"),
            "start_time": trip.get("start_time").isoformat() if trip.get("start_time") else None,
            "expected_return_time": trip.get("expected_return_time").isoformat() if trip.get("expected_return_time") else None,
            "status": trip.get("status"),
            "last_location": trip.get("location_history")[-1] if trip.get("location_history") else None,
            "location_history": trip.get("location_history"),
            "crew_members": trip.get("crew_members", [])
        })
    return {"success": True, "trips": results}

@app.post("/api/admin/mark-found/{trip_id}")
async def api_mark_trip_found(trip_id: str):
    try:
        result = trips_collection.update_one(
            {"_id": ObjectId(trip_id)},
            {"$set": {"status": "Returned", "end_time": datetime.datetime.now()}}
        )
        if result.modified_count > 0:
            return {"success": True, "message": "Vessel marked as Safe"}
        return {"success": False, "message": "Trip not found"}
    except Exception as e:
        return {"success": False, "message": str(e)}

@app.post("/api/admin/alert-nearby")
async def api_alert_nearby_boats(params: dict):
    # radius in km
    radius = params.get("radius", 10.0) 
    lat = params.get("lat")
    lon = params.get("lon")
    boat_id = params.get("boat_id", "Unknown Vessel")

    if lat is None or lon is None:
        return {"success": False, "message": "Missing coordinates"}

    # Haversine distance helper
    def get_distance(lat1, lon1, lat2, lon2):
        R = 6371 # Earth radius
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
        c = 2 * math.asin(math.sqrt(a))
        return R * c

    # Find all boats currently "At Sea"
    active_boats = list(trips_collection.find({"status": "At Sea"}))
    nearby_notified = 0

    for boat in active_boats:
        if not boat.get("location_history"): continue
        last = boat["location_history"][-1]
        dist = get_distance(lat, lon, last["lat"], last["lon"])
        
        if dist <= radius:
            # Create a notification for this fisherman
            notif = {
                "username": boat["fisherman_id"],
                "type": "SAR_REQUEST",
                "message": f"🚨 EMERGENCY: Boat {boat_id} is Overdue/Missing at {lat},{lon}. You are within {dist:.1f}km. Please keep a lookout and report sightings.",
                "timestamp": datetime.datetime.now(),
                "status": "Unread"
            }
            notifications_collection.insert_one(notif)
            nearby_notified += 1

    return {
        "success": True, 
        "message": f"Broadcast sent",
        "nearby_count": nearby_notified
    }
 

@app.post("/api/admin/alert-nearby-officers")
async def api_alert_nearby_officers(params: dict):
    lat = params.get("lat")
    lon = params.get("lon")
    boat_id = params.get("boat_id", "Unknown Vessel")

    if lat is None or lon is None:
        return {"success": False, "message": "Missing coordinates"}

    # Find nearest beach from BEACH_POINTS to identify the local station
    def get_distance(lat1, lon1, lat2, lon2):
        R = 6371
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
        c = 2 * math.asin(math.sqrt(a))
        return R * c

    nearest_beach = None
    min_dist = float('inf')
    for b in BEACH_POINTS:
        dist = get_distance(lat, lon, b["lat"], b["lon"])
        if dist < min_dist:
            min_dist = dist
            nearest_beach = b["name"]

    # Notification logic
    officers = list(users_collection.find({"role": "authority"}))
    notified_count = 0
    
    for off in officers:
        off_loc = str(off.get("location") or "").lower()
        # Check if officer's location matches the nearest beach name
        if nearest_beach.lower() in off_loc or off_loc in nearest_beach.lower():
            notif = {
                "username": off["username"],
                "type": "SAR_OFFICER_DISPATCH",
                "message": f"👮 DISPATCH: Vessel {boat_id} is missing near {nearest_beach} (Dist: {min_dist:.1f}km). You are the closest stationed officer. Initiate SAR immediately.",
                "timestamp": datetime.datetime.now(),
                "status": "Unread",
                "priority": "High"
            }
            notifications_collection.insert_one(notif)
            notified_count += 1
            
    # Fallback: Alert all officers if no one is specifically at that beach
    if notified_count == 0:
        for off in officers:
            notif = {
                "username": off["username"],
                "type": "SAR_PRIMARY_ALERT",
                "message": f"🚨 EMERGENCY: No local officer found for {nearest_beach}. General Search & Rescue alert for vessel {boat_id} at coordinates {lat}, {lon}.",
                "timestamp": datetime.datetime.now(),
                "status": "Unread",
                "priority": "Critical"
            }
            notifications_collection.insert_one(notif)
            notified_count += 1

    return {
        "success": True,
        "message": f"SAR Dispatch sent to {notified_count} officer(s) assigned to {nearest_beach} sector.",
        "sector": nearest_beach,
        "notified_count": notified_count
    }

@app.get("/active-trip/{fisherman_id}")
async def api_get_active_trip(fisherman_id: str):
    # Find the most recent trip that is NOT Returned for this fisherman
    trip = trips_collection.find_one(
        {"fisherman_id": fisherman_id, "status": {"$in": ["At Sea", "Missing"]}},
        sort=[("start_time", -1)]
    )
    if trip:
        return {
            "success": True,
            "trip": {
                "id": str(trip["_id"]),
                "boat_id": trip.get("boat_id"),
                "fisherman_id": trip.get("fisherman_id"),
                "start_time": trip.get("start_time").isoformat(),
                "expected_return_time": trip.get("expected_return_time").isoformat(),
                "status": trip.get("status"),
                "location_history": trip.get("location_history"),
                "crew_members": trip.get("crew_members", [])
            }
        }
    return {"success": False, "message": "No active trip"}

@app.get("/alerts")
async def api_get_alerts():
    alerts = list(system_alerts_collection.find().sort("timestamp", -1))
    results = []
    for alert in alerts:
        results.append({
            "id": str(alert["_id"]),
            "type": alert.get("type"),
            "message": alert.get("message"),
            "boat_id": alert.get("boat_id"),
            "fisherman_id": alert.get("fisherman_id"),
            "location": alert.get("location"),
            "timestamp": alert.get("timestamp").isoformat() if alert.get("timestamp") else None,
            "status": alert.get("status")
        })
    return {"success": True, "alerts": results}

# Cache trained model to avoid re-loading per request.
# _MODEL_CACHE is now defined above with other caches.

# Cache dataset predictions in memory for fast "dataset-based" inference.
# _DATASET_PRED_DF is now defined above with other caches.

def _risk_status_map():
    return {
        0: "Safe (Low Risk)",
        1: "Moderate (Medium Risk)",
        2: "Dangerous (High Risk)"
    }

_WAVE_ESTIMATOR = None  # cached LinearRegression(wind_speed_mps -> wave_height_m)

def _dataset_risk_to_live_format(risk_name: str):
    """
    Convert dataset risk label (Low/Medium/High) into the same status format
    used by the UI (Safe/Moderate/Dangerous).
    """
    name = (risk_name or "").strip().lower()
    if name == "low":
        return {"risk_level": 0, "status": "Safe (Low Risk)"}
    if name == "medium":
        return {"risk_level": 1, "status": "Moderate (Medium Risk)"}
    if name == "high":
        return {"risk_level": 2, "status": "Dangerous (High Risk)"}
    return {"risk_level": 0, "status": "Safe (Low Risk)"}

def _get_dataset_predictions_df():
    global _DATASET_PRED_DF
    if _DATASET_PRED_DF is not None:
        return _DATASET_PRED_DF

    base_dir = os.path.dirname(__file__)
    path = os.path.join(base_dir, DATASET_PREDICTIONS_FILE)
    if not os.path.exists(path):
        print(f"⚠️ Dataset predictions file not found: {path}")
        _DATASET_PRED_DF = pd.DataFrame()
        return _DATASET_PRED_DF

    _DATASET_PRED_DF = pd.read_csv(path)
    return _DATASET_PRED_DF

def _get_cached_model():
    global _MODEL_CACHE
    if _MODEL_CACHE is not None:
        return _MODEL_CACHE
    if os.path.exists(MODEL_FILE):
        _MODEL_CACHE = joblib.load(MODEL_FILE)
        return _MODEL_CACHE
    return None

def _pick_hourly_at_current_time(w_data: dict, key: str, default_value):
    """
    Given Open-Meteo forecast, find the hourly value for [key] that is closest
    to the current time. This is a fallback for when the `current` block is missing.
    """
    hourly = (w_data or {}).get("hourly") or {}
    times = hourly.get("time") or []
    values = hourly.get(key) or []
    if not times or not values:
        return default_value

    # Find the time in the `times` array that is closest to now.
    now = datetime.datetime.now(datetime.timezone.utc)
    
    # The API times sometimes have timezone, sometimes not. Make them all aware.
    def make_aware(t_str):
        dt = datetime.datetime.fromisoformat(t_str)
        if dt.tzinfo is None:
            # If no timezone, assume it's in the same timezone as `now` (UTC)
            return dt.replace(tzinfo=datetime.timezone.utc)
        return dt

    try:
        # Calculate the absolute difference in seconds between `now` and each time in the list.
        time_diffs = [abs((make_aware(t) - now).total_seconds()) for t in times]
        
        # Find the index of the minimum difference.
        closest_idx = time_diffs.index(min(time_diffs))
        
        if closest_idx < len(values):
            return values[closest_idx]
            
    except (ValueError, TypeError) as e:
        # Fallback to the first value in case of parsing errors.
        print(f"Time parsing error in _pick_hourly_at_current_time: {e}")
        return values[0] if values else default_value

    return values[0] if values else default_value

async def _safe_get_json(client: httpx.AsyncClient, url: str, timeout_sec: float = 8.0):
    """
    Fetch JSON with a hard timeout so prediction endpoints never hang.
    Returns None on failure/timeout.
    """
    try:
        resp = await asyncio.wait_for(client.get(url), timeout=timeout_sec)
        return resp.json()
    except Exception:
        return None

def _get_wave_estimator():
    """
    Fit a simple estimator wave_height_m = a * wind_speed_mps + b
    using your enhanced dataset. This lets us predict wave height even
    though the Kerala district raw CSVs don't contain wave height.
    """
    global _WAVE_ESTIMATOR
    if _WAVE_ESTIMATOR is not None:
        return _WAVE_ESTIMATOR

    if not os.path.exists(DATASET_FILE):
        raise FileNotFoundError(f"Missing enhanced dataset: {DATASET_FILE}")

    # Speed optimization:
    # The enhanced dataset is large; fit the simple estimator on a sample.
    df = pd.read_csv(DATASET_FILE, usecols=["wind_speed_mps", "wave_height_m"])
    df = df.dropna(subset=["wind_speed_mps", "wave_height_m"])
    if len(df) < 200:
        raise ValueError("Not enough rows in enhanced dataset to fit wave estimator")

    # Use at most 50k rows for speed (still enough for LinearRegression).
    if len(df) > 50000:
        df = df.sample(n=50000, random_state=42)

    X = df[["wind_speed_mps"]].to_numpy()
    y = df["wave_height_m"].to_numpy()

    est = LinearRegression()
    est.fit(X, y)
    _WAVE_ESTIMATOR = est
    return _WAVE_ESTIMATOR

def _estimate_wave_height_m(wind_speed_mps: float) -> float:
    est = _get_wave_estimator()
    pred = float(est.predict(np.array([[wind_speed_mps]], dtype=float))[0])
    # Keep wave height physically reasonable.
    return max(0.05, pred)

def _find_kerala_dataset_csv(district: str) -> str:
    """
    district: filename without extension (e.g., 'Kochi')
    Search in both `backend/kerala-dataset/` and `backend/kerala-dataset/kerala/`
    """
    base_dir = os.path.dirname(__file__)
    candidates = [
        os.path.join(base_dir, "kerala-dataset", f"{district}.csv"),
        os.path.join(base_dir, "kerala-dataset", "kerala", f"{district}.csv"),
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    # Try case-insensitive match by listing directory files.
    for folder in [os.path.join(base_dir, "kerala-dataset"), os.path.join(base_dir, "kerala-dataset", "kerala")]:
        if not os.path.exists(folder):
            continue
        for fn in os.listdir(folder):
            if fn.lower() == f"{district.lower()}.csv":
                return os.path.join(folder, fn)
    raise FileNotFoundError(f"Kerala district CSV not found for district={district}")

def _parse_kerala_header_location(lines):
    """
    Extract latitude/longitude from POWER CSV header, e.g.
    'Location: latitude  10.2991   longitude 76.1612'
    """
    for line in lines[:40]:
        if "Location:" in line and "latitude" in line and "longitude" in line:
            # Be tolerant to multiple spaces and different capitalization.
            m = re.search(
                r"Location:\\s*latitude\\s*([-0-9.]+)\\s+longitude\\s*([-0-9.]+)",
                line,
                flags=re.IGNORECASE,
            )
            if m:
                return float(m.group(1)), float(m.group(2))
    return None, None

def _load_kerala_district_dataframe(district: str) -> tuple[pd.DataFrame, dict]:
    path = _find_kerala_dataset_csv(district)
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        lines = f.readlines()

    lat, lon = _parse_kerala_header_location(lines)

    # Find the line where the real CSV table starts.
    header_idx = None
    for i, line in enumerate(lines):
        if line.strip().startswith("YEAR,DOY"):
            header_idx = i
            break
    if header_idx is None:
        raise ValueError(f"Could not find POWER data header in {path}")

    # Read the actual table.
    df = pd.read_csv(path, skiprows=header_idx)

    # Normalize column names in case of whitespace.
    df.columns = [str(c).strip() for c in df.columns]
    meta = {
        "district": district,
        "source_file": os.path.basename(path),
        "lat": lat,
        "lon": lon,
    }
    return df, meta

def train_model():
    if os.path.exists(DATASET_FILE):
        print("Training AI with uploaded dataset...")
        df = pd.read_csv(DATASET_FILE)
        # Ensure 'location_encoded' is present for training
        if 'location_encoded' not in df.columns:
            print("Warning: 'location_encoded' column not found in dataset. Training without location encoding.")
            features = ['wind_speed_mps', 'wave_height_m', 'rainfall_mm']
        else:
            features = ['wind_speed_mps', 'wave_height_m', 'rainfall_mm', 'location_encoded']
            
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

# Initial training if model doesn't exist
if not os.path.exists(MODEL_FILE):
    train_model()

@app.get("/predict-live")
async def predict_live(lat: float, lon: float, location_name: str = "Unknown"):
    """
    Get live coastal safety predictions based on coordinates
    Supports CORS requests from frontend (localhost:3000)
    """
    try:
       
        marine_lon = lon
        inland_lon = lon  # NO OFFSET - use exact beach coordinates
        
        marine_url = f"https://marine-api.open-meteo.com/v1/marine?latitude={lat}&longitude={marine_lon}&hourly=wave_height,wind_speed,sea_level_height_msl&current=wave_height,wind_speed"
        weather_url = (
            f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={inland_lon}"
            f"&current=temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m,precipitation_probability,weather_code"
            f"&daily=sunrise,sunset,precipitation_probability_max"
            f"&forecast_days=1"
            f"&hourly=precipitation,temperature_2m,relative_humidity_2m,precipitation_probability,weather_code"
            f"&timezone=Asia/Kolkata"
        )
        
        # 1. Defaults
        curr_wave = 0.5  
        curr_wind_mps = 3.0 
        curr_rain = 0
        curr_tide = 0.0
        data_source = "Default Data"
        curr_temp_c = 30.0
        curr_humidity = 0
        curr_precip_prob = 0
        curr_weather_time = None
        curr_sunrise = "6:15 AM"
        curr_sunset = "6:32 PM"
        curr_high_tide = "2:30 PM"
        curr_low_tide = "8:45 AM"
        confidence = 70.0 # Default confidence

        # 2. Fetch Live Data
        m_data = None
        w_data = None
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                try:
                    # Fetch both APIs in parallel to reduce latency.
                    m_data, w_data = await asyncio.gather(
                        _safe_get_json(client, marine_url),
                        _safe_get_json(client, weather_url),
                    )

                    # Use 'current' data if available for better accuracy
                    m_current = (m_data or {}).get("current", {})
                    w_current = (w_data or {}).get("current", {})

                    if m_current:
                        curr_wave = m_current.get("wave_height", curr_wave)
                        # Marine API wind_speed is in km/h, convert to m/s
                        curr_wind_mps = (m_current.get("wind_speed") or 0) / 3.6
                        data_source = "Marine API (Current)"
                    elif m_data and "hourly" in m_data:
                        h = m_data['hourly']
                        curr_wave = h.get('wave_height', [0.5])[0] or 0.5
                        data_source = "Marine API (Hourly Fallback)"
                    
                    if m_data and "hourly" in m_data:
                        h = m_data['hourly']
                        curr_tide = h.get('sea_level_height_msl', [0.0])[0] or 0.0

                    if w_current:
                        curr_temp_c = w_current.get("temperature_2m", curr_temp_c)
                        curr_humidity = w_current.get("relative_humidity_2m", curr_humidity)
                        curr_rain = w_current.get("rain", w_current.get("precipitation", curr_rain))
                        # Use the LOWEST precipitation probability from first 6 hours to match Google
                        if w_data and "hourly" in w_data:
                            h = w_data["hourly"]
                            probs = h.get("precipitation_probability", [])
                            if len(probs) >= 6:
                                # Take min from first 6 hours - this matches Google's display better
                                curr_precip_prob = min(probs[:6])
                                data_source += " | First 6h Min Precip"
                            else:
                                curr_precip_prob = w_current.get("precipitation_probability", curr_precip_prob)
                        else:
                            curr_precip_prob = w_current.get("precipitation_probability", curr_precip_prob)
                        # Wind from weather API (10m height) usually matches Google better for land/coast
                        if w_current.get("wind_speed_10m"):
                            curr_wind_mps = w_current.get("wind_speed_10m") / 3.6
                        curr_weather_time = w_current.get("time")
                        data_source += " | Weather API (Current)"
                    else:
                        # Fallback to current_weather or hourly
                        w_cw = (w_data or {}).get("current_weather", {})
                        if w_cw:
                            curr_temp_c = w_cw.get("temperature", curr_temp_c)
                            curr_wind_mps = (w_cw.get("windspeed", 0) or 0) / 3.6
                            curr_weather_time = w_cw.get("time")
                        
                        # Try lowest from first 6 hours first
                        if w_data and "hourly" in w_data:
                            h = w_data["hourly"]
                            probs = h.get("precipitation_probability", [])
                            if len(probs) >= 6:
                                curr_precip_prob = min(probs[:6])
                                data_source += " | First 6h Min Precip"
                        
                        # If still no precip prob, use hourly at current time
                        if curr_precip_prob == 0:
                            curr_precip_prob = int(_pick_hourly_at_current_time(w_data or {}, "precipitation_probability", curr_precip_prob) or curr_precip_prob)
                        
                        curr_temp_c = (
                            curr_temp_c or _pick_hourly_at_current_time(w_data or {}, "temperature_2m", curr_temp_c)
                        )
                        curr_humidity = int(_pick_hourly_at_current_time(w_data or {}, "relative_humidity_2m", curr_humidity) or curr_humidity)
                        curr_rain = float(_pick_hourly_at_current_time(w_data or {}, "precipitation", curr_rain) or curr_rain)
                        data_source += " | Weather API (Fallback)"

                    # 2.3 Extract Daily Sun Timings
                    if w_data and "daily" in w_data:
                        d = w_data["daily"]
                        if d.get("sunrise") and len(d["sunrise"]) > 0:
                            # Format "2024-03-21T06:15" -> "6:15 AM"
                            try:
                                sr_dt = datetime.datetime.fromisoformat(d["sunrise"][0])
                                curr_sunrise = sr_dt.strftime("%I:%M %p").lstrip('0')
                                ss_dt = datetime.datetime.fromisoformat(d["sunset"][0])
                                curr_sunset = ss_dt.strftime("%I:%M %p").lstrip('0')
                            except: pass

                    # 2.4 Extract Tides from Marine Hourly
                    if m_data and "hourly" in m_data:
                        h = m_data["hourly"]
                        times = h.get("time", [])
                        tide_levels = h.get("sea_level_height_msl", [])
                        if len(tide_levels) >= 24:
                            # Simple peak/trough finding for next 24 hours
                            # high tide is max, low is min
                            temp_levels = [l for l in tide_levels[:24] if l is not None]
                            if temp_levels:
                                max_idx = tide_levels.index(max(temp_levels))
                                min_idx = tide_levels.index(min(temp_levels))
                                try:
                                    ht_dt = datetime.datetime.fromisoformat(times[max_idx])
                                    curr_high_tide = ht_dt.strftime("%I:%M %p").lstrip('0')
                                    lt_dt = datetime.datetime.fromisoformat(times[min_idx])
                                    curr_low_tide = lt_dt.strftime("%I:%M %p").lstrip('0')
                                except: pass
                except Exception as e:
                    # Keep defaults if the API fetch/parsing fails.
                    m_data = None
                    w_data = None
                    print(f"Error fetching live data: {e}")
        except Exception as e:
            print(f"Error fetching live data: {e}")

        # 2.5 Extract Hourly Forecast (Next 8 hours)
        hourly_forecast = []
        if w_data and "hourly" in w_data:
            wh = w_data["hourly"]
            w_times = wh.get("time", [])
            w_temps = wh.get("temperature_2m", [])
            w_rain = wh.get("precipitation", [])
            
            # Find current index
            now_idx = 0
            now_utc = datetime.datetime.now(datetime.timezone.utc)
            min_diff = float('inf')
            for i, t_str in enumerate(w_times):
                try:
                    t_dt = datetime.datetime.fromisoformat(t_str).replace(tzinfo=datetime.timezone.utc)
                    diff = abs((t_dt - now_utc).total_seconds())
                    if diff < min_diff:
                        min_diff = diff
                        now_idx = i
                except: pass
            
            for i in range(now_idx, min(now_idx + 8, len(w_times))):
                try:
                    t_dt = datetime.datetime.fromisoformat(w_times[i])
                    time_label = t_dt.strftime("%I %p").lstrip('0')
                    temp = w_temps[i] if i < len(w_temps) else curr_temp_c
                    rain = w_rain[i] if i < len(w_rain) else 0
                    
                    hourly_forecast.append({
                        "time": time_label if i > now_idx else "Now",
                        "temp": round(float(temp), 1),
                        "rain": round(float(rain), 2),
                        "icon": "🌧️" if rain > 0.5 else "☀️" if temp > 28 else "⛅"
                    })
                except: pass
        
        # Keep rule-based risk as a fallback, but prefer ML prediction when available.
        status_map = {
            0: "Safe (Low Risk)",
            1: "Moderate (Medium Risk)",
            2: "Dangerous (High Risk)"
        }

        wind_kmh = curr_wind_mps * 3.6
        risk_level = 0

        if curr_wave > 2.5 or wind_kmh > 30 or curr_rain > 10:
            risk_level = 2
        elif curr_wave > 1.8 or wind_kmh > 20 or curr_rain > 5:
            risk_level = 1

        status = status_map.get(risk_level, "Safe (Low Risk)")

        # AI Prediction Logic (Optional Blend)
        try:
            loaded_model = _get_cached_model()
            if loaded_model is not None:
                loc_code = _get_location_encoded(location_name)
                prediction_data = pd.DataFrame(
                    [[curr_wind_mps, curr_wave, curr_rain, loc_code]], 
                    columns=['wind_speed_mps', 'wave_height_m', 'rainfall_mm', 'location_encoded']
                )
                pred = loaded_model.predict(prediction_data)
                final_risk = int(pred[0])

                # Override rule-based decision with ML prediction.
                risk_level = final_risk
                status = status_map.get(final_risk, status)
                
                # Confidence Score (Proximity to Class)
                try:
                    probs = loaded_model.predict_proba(prediction_data)[0]
                    confidence = float(max(probs) * 100)
                except:
                    confidence = 85.0
        except Exception as e:
            print(f"Prediction Error: {e}")
            confidence = 70.0

        # 4. Emergency Support Details - Custom per beach
        beach_help_distances = {
            "Kovalam Beach": 2.5,
            "Varkala Beach": 3.0,
            "Shankumugham Beach": 1.8,
            "Poovar Beach": 4.2,
            "Thumba Beach": 2.0,
            "Kappil Beach (TVM)": 3.5,
            "Perumathura Beach": 4.0,
            "Kollam Beach": 2.2,
            "Thirumullavaram Beach": 2.8,
            "Thanni Beach": 3.8,
            "Azheekal Beach (Kollam)": 4.5,
            "Mundakkal Beach": 1.5,
            "Thekkumbhagam Beach": 3.2,
            "Pozhikara Beach": 4.8,
            "Alappuzha Beach": 2.0,
            "Marari Beach": 3.5,
            "Azheekal Beach": 3.0,
            "Arthunkal Beach": 2.8,
            "Thottappally Beach": 3.8,
            "Pallana Beach": 4.2,
            "Thumpoly Beach": 2.5,
            "Cherai Beach": 1.8,
            "Vypin Beach": 2.2,
            "Puthuvype Beach": 2.5,
            "Kuzhuppilly Beach": 3.0,
            "Chellanam Beach": 4.0,
            "Chavakkad Beach": 2.8,
            "Munakkal Beach": 3.2,
            "Snehatheeram Beach": 2.0,
            "Padinjarekkara Beach": 3.5,
            "Ponnani Beach": 3.8,
            "Tanur Beach": 4.2,
            "Payyoli Beach": 2.5,
            "Thikkodi Beach": 3.0,
            "Kappad Beach": 2.2,
            "Kozhikode Beach": 1.5,
            "Beypore Beach": 2.0,
            "Parappanangadi Beach": 3.5,
            "Kannur Beach": 2.0,
            "Payyambalam Beach": 1.8,
            "Meenkunnu Beach": 2.5,
            "Dharmadam Beach": 3.0,
            "Muzhappilangad Beach": 2.8,
            "Kasaragod Beach": 3.5,
            "Bekal Beach": 3.2,
            "Cheruvathur Beach": 4.0,
            "Thalangara Beach": 2.5
        }
        
        avg_help_dist = beach_help_distances.get(location_name, 5.0)
        help_line = "1091 (Coast Guard) / 108 (Ambulance)"
        
        # 5. Database save attempt
        history_entry = {
            "location": {"lat": lat, "lon": lon},
            "status": status,
            "risk_level": risk_level,
            "weather_data": {
                "wave": round(curr_wave, 2),
                "wind": round(curr_wind_mps, 2),
                "wind_kmh": round(wind_kmh, 1),
                "rain": curr_rain,
                "tide": round(curr_tide, 2)
            },
            "timestamp": datetime.datetime.utcnow(),
            "source": data_source
        }
        
        try:
            history_collection.insert_one(history_entry)
        except Exception as e:
            print(f"MongoDB Error: {e}")
        
        # Return response
        return {
            "status": status,
            "risk_level": risk_level,
            "wave": round(curr_wave, 2),
            "wind_mps": round(curr_wind_mps, 2),
            "wind_kmh": round(wind_kmh, 1),
            "rain": round(curr_rain, 2),
            "tide_level": round(curr_tide, 2),
            "temperature": round(float(curr_temp_c), 1),
            "humidity": curr_humidity,
            "precipitation_probability": curr_precip_prob,
            "weather_time": curr_weather_time,
            "is_raining": curr_rain > 0.5,
            "help_distance": avg_help_dist,
            "emergency_contact": help_line,
            "location": {"lat": lat, "lon": lon},
            "source": data_source,
            "timestamp": datetime.datetime.utcnow().isoformat(),
            "ai_confidence": round(confidence, 1),
            "sunrise": curr_sunrise,
            "sunset": curr_sunset,
            "high_tide": curr_high_tide,
            "low_tide": curr_low_tide,
            "hourly_forecast": hourly_forecast
        }
        
    except Exception as e:
        print(f"Unexpected Error in predict_live: {e}")
        return {
            "status": "Error",
            "error": str(e)[:100],
            "wave": 0.0,
            "wind_mps": 0.0,
            "rain": 0.0,
            "is_raining": False,
            "location": {"lat": lat, "lon": lon},
            "source": "Error State",
            "temperature": 0,
            "humidity": 0,
            "precipitation_probability": 0,
            "weather_time": None,
            "ai_confidence": 0.0
        }

@app.get("/predict-both")
async def predict_both(lat: float, lon: float, location_name: str = "Unknown"):
    """
    Return both predictions:
    - live_prediction: uses Open-Meteo live wave/wind/rain + ML/rules
    - dataset_prediction: finds the closest match in coastal_safety_predictions.csv
      and returns that row's risk classification.
    """
    # Reuse the same live logic by calling the endpoint logic internally.
    # (We can't directly call HTTP, so we recompute the live inputs here.)
    try:
        # Spatial Hybrid Adjustment - NO OFFSET (use exact coordinates)
        # Identical logic to predict_live to ensure consistent dashboard values.
        marine_lon = lon
        inland_lon = lon  # NO OFFSET
        
        marine_url = f"https://marine-api.open-meteo.com/v1/marine?latitude={lat}&longitude={marine_lon}&hourly=wave_height,wind_speed,sea_level_height_msl&current=wave_height,wind_speed"
        weather_url = (
            f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={inland_lon}"
            f"&current=temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m,precipitation_probability"
            f"&daily=sunrise,sunset"
            f"&forecast_days=1"
            f"&hourly=precipitation,temperature_2m,relative_humidity_2m,precipitation_probability"
            f"&timezone=Asia/Kolkata"
            f"&models=best_match"
        )

        # Defaults
        curr_wave = 0.5
        curr_wind_mps = 3.0
        curr_rain = 0.0
        curr_tide = 0.0
        data_source = "Default Data"
        curr_temp_c = 30.0
        curr_humidity = 0
        curr_precip_prob = 0
        curr_weather_time = None
        curr_sunrise = "6:15 AM"
        curr_sunset = "6:32 PM"
        curr_high_tide = "2:30 PM"
        curr_low_tide = "8:45 AM"
        ai_confidence = 70.0

        # Fetch live data
        async with httpx.AsyncClient(timeout=10.0) as client:
            try:
                # Fetch both APIs in parallel to reduce latency.
                m_data, w_data = await asyncio.gather(
                    _safe_get_json(client, marine_url),
                    _safe_get_json(client, weather_url),
                )

                # Prioritize `current` for accuracy, but use fallbacks
                w_current = (w_data or {}).get("current", {})
                m_current = (m_data or {}).get("current", {})

                # Time
                curr_weather_time = w_current.get("time") or (w_data or {}).get("current_weather", {}).get("time")

                # Temperature
                curr_temp_c = w_current.get("temperature_2m") or (w_data or {}).get("current_weather", {}).get("temperature") or _pick_hourly_at_current_time(w_data or {}, "temperature_2m", 30.0)

                # Humidity
                curr_humidity = w_current.get("relative_humidity_2m") or _pick_hourly_at_current_time(w_data or {}, "relative_humidity_2m", 70)

                # Precipitation
                curr_precip_prob = w_current.get("precipitation_probability") or _pick_hourly_at_current_time(w_data or {}, "precipitation_probability", 0)
                curr_rain = w_current.get("rain") or w_current.get("precipitation") or _pick_hourly_at_current_time(w_data or {}, "precipitation", 0.0)

                # Wind Speed (m/s)
                if w_current.get("wind_speed_10m"):
                    # Weather API wind is km/h, convert to m/s
                    curr_wind_mps = w_current.get("wind_speed_10m") / 3.6
                    data_source = "Weather API (Current)"
                elif m_current.get("wind_speed"):
                    # Marine API wind_speed is in km/h, convert to m/s
                    curr_wind_mps = (m_current.get("wind_speed") or 0) / 3.6
                    data_source = "Marine API (Current)"
                else:
                    # Fallback to older fields or default
                    curr_wind_mps = ((w_data or {}).get("current_weather", {}).get("windspeed", 0) or 0) / 3.6
                    data_source = "Weather API (Fallback)"
                
                # Wave Height (m)
                curr_wave = m_current.get("wave_height") or (m_data and "hourly" in m_data and (m_data["hourly"].get("wave_height", [0.5])[0] or 0.5)) or 0.5

                # Tide Level (m)
                curr_tide = (m_data and "hourly" in m_data and (m_data["hourly"].get("sea_level_height_msl", [0.0])[0] or 0.0)) or 0.0

            except Exception:
                curr_wave, curr_wind_mps, curr_rain, curr_tide = 0.5, 3.0, 0.0, 0.0
                curr_temp_c = 30.0
                curr_humidity = 0
                curr_precip_prob = 0
                curr_rain = 0.0
                curr_weather_time = None
                data_source = "Default Data (API Failed)"

            # Daily Sun/Tide timings for predict-both
            if w_data and "daily" in w_data:
                d = w_data["daily"]
                if d.get("sunrise") and len(d["sunrise"]) > 0:
                    try:
                        sr_dt = datetime.datetime.fromisoformat(d["sunrise"][0])
                        curr_sunrise = sr_dt.strftime("%I:%M %p").lstrip('0')
                        ss_dt = datetime.datetime.fromisoformat(d["sunset"][0])
                        curr_sunset = ss_dt.strftime("%I:%M %p").lstrip('0')
                    except: pass

            if m_data and "hourly" in m_data:
                h = m_data["hourly"]
                times = h.get("time", [])
                tide_levels = h.get("sea_level_height_msl", [])
                if len(tide_levels) >= 24:
                    temp_levels = [l for l in tide_levels[:24] if l is not None]
                    if temp_levels:
                        max_idx = tide_levels.index(max(temp_levels))
                        min_idx = tide_levels.index(min(temp_levels))
                        try:
                            ht_dt = datetime.datetime.fromisoformat(times[max_idx])
                            curr_high_tide = ht_dt.strftime("%I:%M %p").lstrip('0')
                            lt_dt = datetime.datetime.fromisoformat(times[min_idx])
                            curr_low_tide = lt_dt.strftime("%I:%M %p").lstrip('0')
                        except: pass

        # Compute live risk (rules + ML override when model exists)
        status_map = _risk_status_map()
        wind_kmh = curr_wind_mps * 3.6
        risk_level = 0
        
        # Custom help distances per beach - same as predict-live
        beach_help_distances = {
            "Kovalam Beach": 2.5,
            "Varkala Beach": 3.0,
            "Shankumugham Beach": 1.8,
            "Poovar Beach": 4.2,
            "Thumba Beach": 2.0,
            "Kappil Beach (TVM)": 3.5,
            "Perumathura Beach": 4.0,
            "Kollam Beach": 2.2,
            "Thirumullavaram Beach": 2.8,
            "Thanni Beach": 3.8,
            "Azheekal Beach (Kollam)": 4.5,
            "Mundakkal Beach": 1.5,
            "Thekkumbhagam Beach": 3.2,
            "Pozhikara Beach": 4.8,
            "Alappuzha Beach": 2.0,
            "Marari Beach": 3.5,
            "Azheekal Beach": 3.0,
            "Arthunkal Beach": 2.8,
            "Thottappally Beach": 3.8,
            "Pallana Beach": 4.2,
            "Thumpoly Beach": 2.5,
            "Cherai Beach": 1.8,
            "Vypin Beach": 2.2,
            "Puthuvype Beach": 2.5,
            "Kuzhuppilly Beach": 3.0,
            "Chellanam Beach": 4.0,
            "Chavakkad Beach": 2.8,
            "Munakkal Beach": 3.2,
            "Snehatheeram Beach": 2.0,
            "Padinjarekkara Beach": 3.5,
            "Ponnani Beach": 3.8,
            "Tanur Beach": 4.2,
            "Payyoli Beach": 2.5,
            "Thikkodi Beach": 3.0,
            "Kappad Beach": 2.2,
            "Kozhikode Beach": 1.5,
            "Beypore Beach": 2.0,
            "Parappanangadi Beach": 3.5,
            "Kannur Beach": 2.0,
            "Payyambalam Beach": 1.8,
            "Meenkunnu Beach": 2.5,
            "Dharmadam Beach": 3.0,
            "Muzhappilangad Beach": 2.8,
            "Kasaragod Beach": 3.5,
            "Bekal Beach": 3.2,
            "Cheruvathur Beach": 4.0,
            "Thalangara Beach": 2.5
        }
        
        avg_help_dist = beach_help_distances.get(location_name, 5.0)

        if curr_wave > 2.5 or wind_kmh > 30 or curr_rain > 10:
            risk_level = 2
        elif curr_wave > 1.8 or wind_kmh > 20 or curr_rain > 5:
            risk_level = 1

        status = status_map.get(risk_level, "Safe (Low Risk)")

        loaded_model = _get_cached_model()
        if loaded_model is not None:
            try:
                loc_code = _get_location_encoded(location_name)
                prediction_data = pd.DataFrame(
                    [[curr_wind_mps, curr_wave, curr_rain, loc_code]],
                    columns=["wind_speed_mps", "wave_height_m", "rainfall_mm", "location_encoded"],
                )
                pred = loaded_model.predict(prediction_data)
                final_risk = int(pred[0])
                risk_level = final_risk
                status = status_map.get(final_risk, status)
                try:
                    probs = loaded_model.predict_proba(prediction_data)[0]
                    ai_confidence = float(max(probs) * 100)
                except:
                    pass
            except Exception as e:
                print(f"ML Prediction Error (live): {e}")

        live_prediction = {
            "status": status,
            "risk_level": risk_level,
            "wave": round(curr_wave, 2),
            "wind_mps": round(curr_wind_mps, 2),
            "wind_kmh": round(wind_kmh, 1),
            "rain": round(curr_rain, 2),
            "tide_level": round(curr_tide, 2),
            "is_raining": curr_rain > 0.5,
            "temperature": round(float(curr_temp_c), 1),
            "humidity": curr_humidity,
            "precipitation_probability": curr_precip_prob,
            "weather_time": curr_weather_time,
            "help_distance": avg_help_dist,
            "emergency_contact": "1091 (Coast Guard) / 108 (Ambulance)",
            "location": {"lat": lat, "lon": lon},
            "source": data_source,
            "timestamp": datetime.datetime.utcnow().isoformat(),
            "ai_confidence": round(ai_confidence, 1),
            "sunrise": curr_sunrise,
            "sunset": curr_sunset,
            "high_tide": curr_high_tide,
            "low_tide": curr_low_tide
        }

        # Dataset-based prediction: nearest row in coastal_safety_predictions.csv
        df_preds = _get_dataset_predictions_df()
        if df_preds is None or df_preds.empty:
            dataset_prediction = {
                "status": "Dataset not available",
                "risk_level": 0,
                "risk_level_name": "Unknown",
                "weather_severity": 0.0,
                "cyclone_flag": 0,
                "source": DATASET_PREDICTIONS_FILE,
            }
        else:
            # Distance using only the columns that exist in coastal_safety_predictions.csv
            # (wind_speed_mps, wave_height_m, rainfall_mm).
            df = df_preds.copy()
            for col in ["wind_speed_mps", "wave_height_m", "rainfall_mm"]:
                if col not in df.columns:
                    raise ValueError(f"Missing expected dataset column: {col}")

            df["distance"] = (
                (df["wind_speed_mps"] - curr_wind_mps).abs()
                + (df["wave_height_m"] - curr_wave).abs()
                + (df["rainfall_mm"] - float(curr_rain)).abs()
            )

            nearest = df.loc[df["distance"].idxmin()]
            dataset_risk_name = str(nearest.get("risk_level", "Low"))
            mapped = _dataset_risk_to_live_format(dataset_risk_name)

            dataset_prediction = {
                "status": mapped["status"],
                "risk_level": mapped["risk_level"],
                "risk_level_name": dataset_risk_name,
                "weather_severity": float(nearest.get("weather_severity", 0.0)),
                "cyclone_flag": int(nearest.get("cyclone_flag", 0)),
                "source": f"Nearest match in {DATASET_PREDICTIONS_FILE}",
            }

        return {
            "live_prediction": live_prediction,
            "dataset_prediction": dataset_prediction,
            "historical_benchmarking": _get_historical_benchmarks(curr_wind_mps, curr_wave, curr_rain, location_name)
        }
    except Exception as e:
        return {
            "status": "Error",
            "error": str(e)[:200],
            "live_prediction": None,
            "dataset_prediction": None,
        }

@app.get("/predict-kerala-district")
async def predict_kerala_district(district: str):
    """
    Predict risk using Kerala district raw POWER dataset (district-wise CSV).
    Steps:
    - Load district CSV and take the latest row (most recent YEAR/DOY).
    - Use WS2M -> wind_speed_mps, PRECTOTCORR -> rainfall_mm, T2M -> temperature.
    - Estimate wave_height_m from wind_speed_mps using enhanced dataset.
    - Use model.pkl (trained on wind/wave/rain) if available; else fall back to rules.
    """
    try:
        if not district:
            raise ValueError("district is required")

        df, meta = _load_kerala_district_dataframe(district)
        required = ["WS2M", "PRECTOTCORR", "T2M"]
        for c in required:
            if c not in df.columns:
                raise ValueError(f"Kerala dataset missing column: {c}")

        df_valid = df.dropna(subset=required).copy()
        df_valid["YEAR"] = pd.to_numeric(df_valid.get("YEAR"), errors="coerce")
        df_valid["DOY"] = pd.to_numeric(df_valid.get("DOY"), errors="coerce")
        df_valid = df_valid.dropna(subset=["YEAR", "DOY"])

        # Choose the row closest to *today's* day-of-year (DOY).
        # If multiple years match equally well, prefer the newest year in the file.
        today = datetime.datetime.now()
        today_doy = int(today.timetuple().tm_yday)

        df_valid["doy_diff"] = (df_valid["DOY"] - today_doy).abs()
        min_diff = float(df_valid["doy_diff"].min())
        candidates = df_valid[df_valid["doy_diff"] == min_diff].copy()
        candidates = candidates.sort_values("YEAR", ascending=False)
        picked = candidates.iloc[0]

        wind_speed_mps = float(picked["WS2M"])
        rainfall_mm = float(picked["PRECTOTCORR"])
        temperature_c = float(picked["T2M"])

        wave_height_m = _estimate_wave_height_m(wind_speed_mps)
        wind_kmh = wind_speed_mps * 3.6

        # Default fallback decision (if ML fails)
        risk_level = 0
        if wave_height_m > 2.5 or wind_kmh > 30 or rainfall_mm > 10:
            risk_level = 2
        elif wave_height_m > 1.8 or wind_kmh > 20 or rainfall_mm > 5:
            risk_level = 1

        # AI Prediction & Rule-based fallback
        status_map = _risk_status_map()
        status = status_map.get(risk_level, "Safe (Low Risk)")
        ai_confidence = 80.0
        historical_benchmarking = None
        
        try:
            loaded_model = _get_cached_model()
            if loaded_model is not None:
                loc_code = _get_location_encoded(district)
                prediction_data = pd.DataFrame(
                    [[wind_speed_mps, wave_height_m, rainfall_mm, loc_code]],
                    columns=["wind_speed_mps", "wave_height_m", "rainfall_mm", "location_encoded"],
                )
                pred = loaded_model.predict(prediction_data)
                final_risk = int(pred[0])
                risk_level = final_risk
                status = status_map.get(final_risk, status)
                
                # Confidence Score
                try:
                    probs = loaded_model.predict_proba(prediction_data)[0]
                    ai_confidence = float(max(probs) * 100)
                except:
                    pass
            
            # Add Danger Benchmarking
            historical_benchmarking = _get_historical_benchmarks(wind_speed_mps, wave_height_m, rainfall_mm, district)
            
        except Exception as e:
            print(f"ML Prediction Error (kerala): {e}")

        risk_label = {0: "Low", 1: "Medium", 2: "High"}.get(risk_level, "Low")

        return {
            "status": status,
            "risk_level": risk_level,
            "risk_level_name": risk_label,
            "wind_mps": round(wind_speed_mps, 2),
            "wind_kmh": round(wind_kmh, 1),
            "wave_height_m": round(wave_height_m, 2),
            "rainfall_mm": round(rainfall_mm, 2),
            "temperature_C": round(temperature_c, 1),
            "ai_confidence": round(ai_confidence, 1),
            "historical_benchmarking": historical_benchmarking,
            "dataset_time": "Historical Patterns Matched",
            "location": {"lat": meta.get("lat"), "lon": meta.get("lon")},
            "source": "AI Analysed (NASA & Historical Dataset)",
        }
    except Exception as e:
        return {
            "status": "Error",
            "error": str(e)[:200],
        }

# Fish Sales Collections
fish_listings_collection = db["fish_listings"]
fish_preorders_collection = db["fish_preorders"]

# Fish Listings API endpoints
@app.post("/api/fish-listings")
async def create_fish_listing(listing_data: dict):
    try:
        listing_data["_id"] = str(datetime.datetime.utcnow().timestamp())  # Simple ID
        fish_listings_collection.insert_one(listing_data)
        return {"success": True, "message": "Fish listing created successfully", "listingId": listing_data["_id"]}
    except Exception as e:
        return {"success": False, "message": f"Error creating listing: {str(e)}"}

@app.get("/api/fish-listings/user/{username}")
async def get_fisherman_listings(username: str):
    try:
        # Case-insensitive search for listings
        listings = list(fish_listings_collection.find())
        user_listings = []
        for l in listings:
            if l.get("fishermanName", "").lower() == username.lower():
                l["_id"] = str(l["_id"])
                user_listings.append(l)
        return user_listings
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/incidents")
async def create_incident(incident: dict):
    try:
        required = ["reporterUsername", "role", "category", "lat", "lon"]
        missing = [k for k in required if incident.get(k) in [None, ""]]
        if missing:
            return {"success": False, "message": f"Missing fields: {missing}"}
        incident["_id"] = str(datetime.datetime.utcnow().timestamp())
        incident["status"] = "pending"
        incident["createdAt"] = datetime.datetime.utcnow()
        # photoData is optional base64; store as-is for MVP
        incidents_collection.insert_one(incident)
        return {"success": True, "incidentId": incident["_id"], "incident": {**incident, "_id": str(incident["_id"])}}
    except Exception as e:
        return {"success": False, "message": f"Error creating incident: {str(e)}"}

@app.get("/api/incidents")
async def list_incidents(status: str = None, reporterUsername: str = None):
    try:
        query = {}
        if status:
            query["status"] = status
        if reporterUsername:
            query["reporterUsername"] = reporterUsername
        items = list(incidents_collection.find(query))
        for it in items:
            it["_id"] = str(it["_id"])
        return items
    except Exception as e:
        return {"error": str(e)}

@app.put("/api/incidents/{incident_id}/status")
async def update_incident_status(incident_id: str, body: dict):
    try:
        status = body.get("status")
        if status not in ["pending", "verified", "rejected"]:
            return {"success": False, "message": "Invalid status"}
        update = {"status": status, "updatedAt": datetime.datetime.utcnow()}
        if status == "verified":
            update["verifiedAt"] = datetime.datetime.utcnow()
            update["verifiedBy"] = body.get("verifiedBy", "authority")
        result = incidents_collection.update_one({"_id": incident_id}, {"$set": update})
        if result.modified_count > 0:
            return {"success": True}
        return {"success": False, "message": "Incident not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating incident: {str(e)}"}

@app.get("/api/resorts")
async def get_resorts(beach: str = None):
    try:
        items = list(resorts_collection.find({} if not beach else {"beach": beach}))
        if not items:
            defaults = [
                {"_id": "resort_cherai_1", "name": "Blue Waves Resort", "beach": "Cherai Beach", "location": "Kochi", "pricePerNight": 3500, "rating": 4.5, "availableRooms": 8, "image": "https://images.unsplash.com/photo-1501117716987-c8e3f9b5e1b8?w=800"},
                {"_id": "resort_kovalam_1", "name": "Lighthouse Retreat", "beach": "Kovalam Beach", "location": "Trivandrum", "pricePerNight": 4200, "rating": 4.6, "availableRooms": 5, "image": "https://images.unsplash.com/photo-1501117716987-c8e3f9b5e1b8?w=800"},
                {"_id": "resort_varkala_1", "name": "Cliffside Stay", "beach": "Varkala Beach", "location": "Trivandrum", "pricePerNight": 3800, "rating": 4.4, "availableRooms": 6, "image": "https://images.unsplash.com/photo-1496417263034-38ec4f0b665a?w=800"},
                {"_id": "resort_alleppey_1", "name": "Backwater Villa", "beach": "Alleppey Beach", "location": "Alappuzha", "pricePerNight": 5000, "rating": 4.7, "availableRooms": 4, "image": "https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=800"}
            ]
            for d in defaults:
                resorts_collection.insert_one(d)
            items = list(resorts_collection.find({} if not beach else {"beach": beach}))
        for it in items:
            it["_id"] = str(it["_id"])
        return items
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/resorts")
async def create_resort(resort: dict):
    try:
        required = ["name", "beach", "location", "pricePerNight"]
        missing = [k for k in required if resort.get(k) in [None, ""]]
        if missing:
            return {"success": False, "message": f"Missing fields: {missing}"}
        resort["_id"] = str(datetime.datetime.utcnow().timestamp())
        resort["createdAt"] = datetime.datetime.utcnow()
        
        # Ensure numeric types
        if "pricePerNight" in resort:
            try: resort["pricePerNight"] = float(resort["pricePerNight"])
            except: pass
        if "availableRooms" in resort:
            try: resort["availableRooms"] = int(resort["availableRooms"])
            except: pass
        if "rating" in resort:
            try: resort["rating"] = float(resort["rating"])
            except: pass
            
        resorts_collection.insert_one(resort)
        return {"success": True, "resortId": resort["_id"]}
    except Exception as e:
        return {"success": False, "message": str(e)}

@app.post("/api/resort-bookings")
async def create_resort_booking(data: dict):
    try:
        required = ["touristName", "phone", "resortId", "resortName", "beach", "checkInDate", "nights", "rooms", "guests"]
        missing = [k for k in required if data.get(k) in [None, ""]]
        if missing:
            return {"success": False, "message": f"Missing fields: {missing}"}
        
        # Check room availability
        resort = resorts_collection.find_one({"_id": data["resortId"]})
        if not resort:
            return {"success": False, "message": "Resort not found"}
        
        requested_rooms = int(data["rooms"])
        available_rooms = int(resort.get("availableRooms", 0))
        
        if requested_rooms > available_rooms:
            return {"success": False, "message": f"Sorry! Only {available_rooms} rooms available. You requested {requested_rooms}."}

        # Calculate Total Price
        price_per_night = float(resort.get("pricePerNight", 0))
        total_price = price_per_night * int(data.get("nights", 1)) * requested_rooms
        data["totalPrice"] = total_price

        data["_id"] = str(datetime.datetime.utcnow().timestamp())
        data["status"] = "pending"
        data["createdAt"] = datetime.datetime.utcnow()
        
        resort_bookings_collection.insert_one(data)
        
        # Ensure availableRooms is a numeric type in DB before $inc
        if not isinstance(resort.get("availableRooms"), (int, float)):
             resorts_collection.update_one({"_id": data["resortId"]}, {"$set": {"availableRooms": available_rooms}})

        # Decrement available rooms in resort collection
        resorts_collection.update_one(
            {"_id": data["resortId"]},
            {"$inc": {"availableRooms": -requested_rooms}}
        )
        
        return {"success": True, "bookingId": data["_id"], "totalPrice": total_price}
    except Exception as e:
        return {"success": False, "message": f"Error creating resort booking: {str(e)}"}

@app.get("/api/resort-bookings")
async def list_resort_bookings(touristName: str = None):
    try:
        query = {} if not touristName else {"touristName": touristName}
        items = list(resort_bookings_collection.find(query))
        for it in items:
            it["_id"] = str(it["_id"])
        return items
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/resort-bookings/{booking_id}/cancel")
async def cancel_resort_booking(booking_id: str):
    try:
        booking = resort_bookings_collection.find_one({"_id": booking_id})
        if not booking:
            return {"success": False, "message": "Booking not found"}
        
        if booking.get("status") == "cancelled":
            return {"success": False, "message": "Already cancelled"}

        # Return rooms to inventory
        resort_id = booking.get("resortId")
        rooms = int(booking.get("rooms", 0))
        if resort_id:
            # Type safety: Ensure availableRooms is numeric before $inc
            res_doc = resorts_collection.find_one({"_id": resort_id})
            if res_doc and not isinstance(res_doc.get("availableRooms"), (int, float)):
                resorts_collection.update_one(
                    {"_id": resort_id}, 
                    {"$set": {"availableRooms": int(res_doc.get("availableRooms", 0))}}
                )
            
            resorts_collection.update_one(
                {"_id": resort_id},
                {"$inc": {"availableRooms": rooms}}
            )

        # Handle Refund
        update_data = {
            "status": "cancelled",
            "cancelledAt": datetime.datetime.utcnow()
        }
        
        # Simulate refund if paid
        if booking.get("paymentStatus") == "paid":
            update_data["paymentStatus"] = "refunded"
            update_data["refundId"] = f"REF-{str(datetime.datetime.utcnow().timestamp())[-6:]}"
            update_data["refundedAt"] = datetime.datetime.utcnow()

        resort_bookings_collection.update_one({"_id": booking_id}, {"$set": update_data})

        # Notify
        notifications_collection.insert_one({
            "username": booking.get("touristName"),
            "title": "Resort Booking Cancelled",
            "message": f"Your booking for {booking.get('resortName')} has been cancelled. { 'Refund processed successfully.' if update_data.get('paymentStatus') == 'refunded' else '' }",
            "type": "resort",
            "bookingId": booking_id,
            "read": False,
            "timestamp": datetime.datetime.utcnow()
        })

        return {
            "success": True, 
            "message": "Booking cancelled successfully", 
            "refunded": update_data.get("paymentStatus") == "refunded",
            "refundId": update_data.get("refundId")
        }
    except Exception as e:
        return {"success": False, "message": str(e)}

@app.put("/api/resort-bookings/{booking_id}/status")
async def update_resort_booking_status(booking_id: str, body: dict):
    try:
        status = body.get("status")
        if status not in ["pending", "confirmed", "cancelled", "completed"]:
            return {"success": False, "message": "Invalid status"}
        result = resort_bookings_collection.update_one(
            {"_id": booking_id},
            {"$set": {"status": status, "updatedAt": datetime.datetime.utcnow()}}
        )
        if result.modified_count > 0:
            # Create notification for tourist
            booking = resort_bookings_collection.find_one({"_id": booking_id})
            if booking:
                notifications_collection.insert_one({
                    "username": booking.get("touristName"),
                    "title": f"Resort Booking {status.capitalize()}",
                    "message": f"Your booking for {booking.get('resortName')} at {booking.get('beach')} has been {status}.",
                    "type": "resort",
                    "bookingId": booking_id,
                    "read": False,
                    "timestamp": datetime.datetime.utcnow()
                })
            return {"success": True}
        return {"success": False, "message": "Resort booking not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating resort booking: {str(e)}"}

async def compute_risk_score(lat, lon):
    try:
        wind = 0.0
        swell = 0.0
        rain = 0.0
        # Pull live weather from local endpoint if available
        try:
            r = requests.get("http://127.0.0.1:8000/predict-live", params={"lat": lat, "lon": lon}, timeout=10)
            if r.status_code < 300:
                data = r.json()
                wind = float(data.get("wind_mps", 0.0))
                rain = float(data.get("rain", 0.0))
                # Derive swell as proxy if not provided (placeholder)
                swell = 0.5 * wind
        except Exception:
            pass
        # Normalize 0..1
        wind_n = min(wind / 15.0, 1.0)  # 15 m/s ~ high
        swell_n = min(swell / 3.0, 1.0) # 3 m swell high
        rain_n = min(rain / 15.0, 1.0)  # 15 mm/h heavy
        # Incident density (verified in last 12h within ~10km)
        now = datetime.datetime.utcnow()
        twelve_h = now - datetime.timedelta(hours=12)
        lat_delta = 0.1
        lon_delta = 0.1
        incidents_count = incidents_collection.count_documents({
            "status": "verified",
            "createdAt": {"$gte": twelve_h},
            "lat": {"$gte": lat - lat_delta, "$lte": lat + lat_delta},
            "lon": {"$gte": lon - lon_delta, "$lte": lon + lon_delta}
        })
        inc_n = min(incidents_count / 5.0, 1.0)  # 5+ incidents saturates
        score = 0.35 * wind_n + 0.25 * swell_n + 0.15 * rain_n + 0.25 * inc_n
        return round(float(score), 3)
    except Exception:
        return 0.0

BEACH_POINTS = [
    {"name": "Kovalam Beach", "lat": 8.3988, "lon": 76.9789},
    {"name": "Varkala Beach", "lat": 8.7379, "lon": 76.7158},
    {"name": "Cherai Beach", "lat": 10.1909, "lon": 76.2132},
    {"name": "Alleppey Beach", "lat": 9.4989, "lon": 76.3388},
    {"name": "Fort Kochi Beach", "lat": 9.9654, "lon": 76.2421},
    {"name": "Kappad Beach", "lat": 11.1684, "lon": 75.8216},
    {"name": "Bekal Beach", "lat": 12.4487, "lon": 75.0286},
    {"name": "Kannur Beach", "lat": 11.9139, "lon": 75.3739},
    {"name": "Kollam Beach", "lat": 8.9139, "lon": 76.5869},
    {"name": "Poovar Beach", "lat": 8.3032, "lon": 77.0700},
]

async def refresh_risk_cache():
    try:
        for b in BEACH_POINTS:
            score = await compute_risk_score(b["lat"], b["lon"])
            risk_cache_collection.update_one(
                {"beachName": b["name"]},
                {"$set": {
                    "beachName": b["name"],
                    "lat": b["lat"],
                    "lon": b["lon"],
                    "risk_score": score,
                    "updatedAt": datetime.datetime.utcnow()
                }},
                upsert=True
            )
    except Exception:
        pass

async def risk_cache_worker():
    # Refresh at startup, then every 20 minutes
    await refresh_risk_cache()
    while True:
        try:
            await asyncio.sleep(1200)
            await refresh_risk_cache()
        except Exception:
            await asyncio.sleep(120)

@app.on_event("startup")
async def start_background_tasks():
    asyncio.create_task(risk_cache_worker())

@app.get("/api/risk/beaches")
async def get_beach_risk():
    items = list(risk_cache_collection.find({}))
    for it in items:
        it["_id"] = str(it.get("_id", ""))
    return items

@app.get("/api/risk/heat")
async def get_risk_heat(minLat: float = None, minLon: float = None, maxLat: float = None, maxLon: float = None):
    query = {}
    if None not in (minLat, minLon, maxLat, maxLon):
        query = {"lat": {"$gte": minLat, "$lte": maxLat}, "lon": {"$gte": minLon, "$lte": maxLon}}
    items = list(risk_cache_collection.find(query))
    return [{"lat": it["lat"], "lon": it["lon"], "weight": it.get("risk_score", 0.0)} for it in items]

@app.get("/api/fish-listings/available")
async def get_available_fish_listings():
    try:
        # Query for listings with status "available" OR no status field (backwards compatibility)
        listings = list(fish_listings_collection.find(
            {"$or": [{"status": "available"}, {"status": {"$exists": False}}]}
        ))
        for listing in listings:
            listing["_id"] = str(listing["_id"])  # Convert ObjectId to string
        return listings
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/activities")
async def get_water_activities():
    try:
        activities = list(water_activities_collection.find({}))
        if not activities:
            defaults = [
                {
                    "_id": "activity_jet_ski",
                    "name": "Jet Ski",
                    "price": 1500,
                    "image": "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800",
                    "location": "Kovalam Beach",
                    "duration": "15 min",
                    "available": True
                },
                {
                    "_id": "activity_parasailing",
                    "name": "Parasailing",
                    "price": 2500,
                    "image": "https://images.unsplash.com/photo-1516796181074-bf453fbfa3e6?w=800",
                    "location": "Varkala Beach",
                    "duration": "10 min",
                    "available": True
                },
                {
                    "_id": "activity_banana_boat",
                    "name": "Banana Boat",
                    "price": 800,
                    "image": "https://images.unsplash.com/photo-1599084993091-1b1571d0a50e?w=800",
                    "location": "Cherai Beach",
                    "duration": "20 min",
                    "available": True
                },
                {
                    "_id": "activity_scuba",
                    "name": "Scuba Diving",
                    "price": 4000,
                    "image": "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=800",
                    "location": "Kovalam Beach",
                    "duration": "45 min",
                    "available": True
                }
            ]
            for a in defaults:
                water_activities_collection.insert_one(a)
            activities = list(water_activities_collection.find({}))
        for a in activities:
            a["_id"] = str(a["_id"])
        return activities
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/activities/new")
async def create_activity_endpoint(activity: dict):
    try:
        required = ["name", "price", "location"]
        missing = [k for k in required if activity.get(k) in [None, ""]]
        if missing:
            return {"success": False, "message": f"Missing fields: {missing}"}
        activity["_id"] = str(datetime.datetime.utcnow().timestamp())
        activity["available"] = activity.get("available", True)
        activity["createdAt"] = datetime.datetime.utcnow()
        water_activities_collection.insert_one(activity)
        return {"success": True, "activityId": activity["_id"]}
    except Exception as e:
        return {"success": False, "message": str(e)}

@app.post("/api/activity-bookings")
async def create_activity_booking(booking: dict):
    try:
        required = ["touristName", "phone", "activityName", "date", "peopleCount", "location"]
        missing = [k for k in required if booking.get(k) in [None, ""]]
        if missing:
            return {"success": False, "message": f"Missing fields: {missing}"}
        
        # Calculate Total Price (Rate * People)
        activity = water_activities_collection.find_one({"name": booking["activityName"]})
        if activity:
            base_price = float(activity.get("price", 0))
            booking["totalPrice"] = base_price * int(booking["peopleCount"])
        else:
            booking["totalPrice"] = 0 # Fallback

        booking["_id"] = str(datetime.datetime.utcnow().timestamp())
        booking["status"] = "pending"
        booking["createdAt"] = datetime.datetime.utcnow()
        activity_bookings_collection.insert_one(booking)
        return {"success": True, "message": "Booking created", "bookingId": booking["_id"], "totalPrice": booking.get("totalPrice")}
    except Exception as e:
        return {"success": False, "message": f"Error creating booking: {str(e)}"}

@app.get("/api/activity-bookings")
async def list_activity_bookings(touristName: str = None):
    try:
        query = {} if not touristName else {"touristName": touristName}
        items = list(activity_bookings_collection.find(query))
        for it in items:
            it["_id"] = str(it["_id"])
        return items
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/activity-bookings/{booking_id}/cancel")
async def cancel_activity_booking(booking_id: str):
    try:
        booking = activity_bookings_collection.find_one({"_id": booking_id})
        if not booking:
            return {"success": False, "message": "Booking not found"}
        
        if booking.get("status") == "cancelled":
            return {"success": False, "message": "Already cancelled"}

        update_data = {
            "status": "cancelled",
            "cancelledAt": datetime.datetime.utcnow()
        }
        
        # Simulate refund if paid
        if booking.get("paymentStatus") == "paid":
            update_data["paymentStatus"] = "refunded"
            update_data["refundId"] = f"REF-{str(datetime.datetime.utcnow().timestamp())[-6:]}"
            update_data["refundedAt"] = datetime.datetime.utcnow()

        activity_bookings_collection.update_one({"_id": booking_id}, {"$set": update_data})

        # Notify
        notifications_collection.insert_one({
            "username": booking.get("touristName"),
            "title": "Activity Cancelled",
            "message": f"Your booking for {booking.get('activityName')} has been cancelled. { 'Refund processed.' if update_data.get('paymentStatus') == 'refunded' else '' }",
            "type": "activity",
            "bookingId": booking_id,
            "read": False,
            "timestamp": datetime.datetime.utcnow()
        })

        return {
            "success": True, 
            "message": "Activity booking cancelled", 
            "refunded": update_data.get("paymentStatus") == "refunded"
        }
    except Exception as e:
        return {"success": False, "message": str(e)}

@app.put("/api/activity-bookings/{booking_id}/status")
async def update_activity_booking_status(booking_id: str, body: dict):
    try:
        status = body.get("status")
        if status not in ["pending", "confirmed", "cancelled", "completed"]:
            return {"success": False, "message": "Invalid status"}
        result = activity_bookings_collection.update_one(
            {"_id": booking_id},
            {"$set": {"status": status, "updatedAt": datetime.datetime.utcnow()}}
        )
        if result.modified_count > 0:
            # Create notification for tourist
            booking = activity_bookings_collection.find_one({"_id": booking_id})
            if booking:
                notifications_collection.insert_one({
                    "username": booking.get("touristName"),
                    "title": f"Activity Booking {status.capitalize()}",
                    "message": f"Your booking for {booking.get('activityName')} at {booking.get('location')} has been {status}.",
                    "type": "activity",
                    "bookingId": booking_id,
                    "read": False,
                    "timestamp": datetime.datetime.utcnow()
                })
            return {"success": True}
        return {"success": False, "message": "Booking not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating booking: {str(e)}"}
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

# Fish Preorders API endpoints
@app.post("/api/fish-preorders")
async def create_fish_preorder(preorder_data: dict):
    try:
        listing_id = preorder_data.get("listingId")
        qty = float(preorder_data.get("quantity", 0))
        if not listing_id or qty <= 0:
            return {"success": False, "message": "Invalid listing or quantity"}
        listing = fish_listings_collection.find_one({"_id": listing_id})
        if not listing:
            return {"success": False, "message": "Listing not found"}
        available = float(listing.get("quantity", 0))
        status = listing.get("status", "available")
        if available <= 0 or status == "sold_out":
            return {"success": False, "message": "Out of stock", "available": available}
        if qty > available:
            return {"success": False, "message": "Insufficient stock", "available": available}
        new_qty = round(available - qty, 2)
        new_status = "available" if new_qty > 0 else "sold_out"
        fish_listings_collection.update_one(
            {"_id": listing_id},
            {"$set": {"quantity": new_qty, "status": new_status, "updatedAt": datetime.datetime.utcnow()}}
        )
        preorder_data["_id"] = str(datetime.datetime.utcnow().timestamp())
        preorder_data["preorderId"] = preorder_data["_id"]
        preorder_data["fishermanName"] = listing.get("fishermanName", "")
        preorder_data["paymentStatus"] = preorder_data.get("paymentStatus", "pending")
        fish_preorders_collection.insert_one(preorder_data)
        updated_listing = fish_listings_collection.find_one({"_id": listing_id})
        if updated_listing:
            updated_listing["_id"] = str(updated_listing["_id"])
        # Save persistent notification
        notifications_collection.insert_one({
            "username": preorder_data["fishermanName"],
            "title": "New Fish Order",
            "text": f"New fish order received! (Qty: {qty}kg of {listing.get('fishName')})",
            "type": "new_order",
            "preorderId": preorder_data["_id"],
            "read": False,
            "timestamp": datetime.datetime.utcnow()
        })

        await fish_updates_manager.broadcast({
            "type": "listing_update",
            "listingId": listing_id,
            "quantity": new_qty,
            "status": new_status
        })
        await fisherman_manager.send_to_user(preorder_data["fishermanName"], {
            "type": "new_order",
            "preorderId": preorder_data["_id"],
            "listingId": listing_id,
            "quantity": qty
        })
        return {"success": True, "message": "Preorder created successfully", "preorderId": preorder_data["_id"], "updatedListing": updated_listing}
    except Exception as e:
        return {"success": False, "message": f"Error creating preorder: {str(e)}"}

@app.get("/api/debug/preorders")
async def debug_preorders():
    """Debug endpoint to see all preorders and listings"""
    try:
        all_preorders = list(fish_preorders_collection.find())
        all_listings = list(fish_listings_collection.find())
        
        for p in all_preorders:
            p["_id"] = str(p["_id"])
        for l in all_listings:
            l["_id"] = str(l["_id"])
        
        return {
            "preorders_count": len(all_preorders),
            "preorders": all_preorders,
            "listings_count": len(all_listings),
            "listings": all_listings
        }
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/fish-preorders/{preorder_id}/cancel")
async def cancel_fish_preorder(preorder_id: str):
    try:
        order = fish_preorders_collection.find_one({"_id": preorder_id})
        if not order:
            return {"success": False, "message": "Order not found"}
        
        if order.get("status") == "cancelled":
            return {"success": False, "message": "Order already cancelled"}

        # Return fish stock to market
        listing_id = order.get("listingId")
        qty = float(order.get("quantity", 0))
        if listing_id:
            listing = fish_listings_collection.find_one({"_id": listing_id})
            if listing:
                # Add back quantity and set status to available
                new_qty = round(float(listing.get("quantity", 0)) + qty, 2)
                fish_listings_collection.update_one(
                    {"_id": listing_id},
                    {"$set": {"quantity": new_qty, "status": "available", "updatedAt": datetime.datetime.utcnow()}}
                )
                
                # Broadcast listing update via WS
                await fish_updates_manager.broadcast({
                    "type": "listing_update",
                    "listingId": listing_id,
                    "quantity": new_qty,
                    "status": "available"
                })

        # Handle Refund
        update_data = {
            "status": "cancelled",
            "cancelledAt": datetime.datetime.utcnow()
        }
        
        # Simulate refund if paid
        if order.get("paymentStatus") == "paid":
            update_data["paymentStatus"] = "refunded"
            update_data["refundId"] = f"REF-{str(datetime.datetime.utcnow().timestamp())[-6:]}"
            update_data["refundedAt"] = datetime.datetime.utcnow()

        fish_preorders_collection.update_one({"_id": preorder_id}, {"$set": update_data})

        # Notify fisherman
        fisherman = order.get("fishermanName")
        if fisherman:
            # Save persistent notification
            notifications_collection.insert_one({
                "username": fisherman,
                "title": "Order Cancelled",
                "text": f"Fish order {preorder_id} for {order.get('fishName')} was cancelled.",
                "type": "order_cancelled",
                "preorderId": preorder_id,
                "read": False,
                "timestamp": datetime.datetime.utcnow()
            })

            await fisherman_manager.send_to_user(fisherman, {
                "type": "order_cancelled",
                "preorderId": preorder_id,
                "fishName": order.get("fishName"),
                "quantity": qty
            })

        # Notify tourist
        notifications_collection.insert_one({
            "username": order.get("touristName"),
            "title": "Fish Order Cancelled",
            "message": f"Order for {order.get('fishName')} ({qty}kg) cancelled properly. { 'Refund of payment initiated.' if update_data.get('paymentStatus') == 'refunded' else '' }",
            "type": "fish",
            "bookingId": preorder_id,
            "read": False,
            "timestamp": datetime.datetime.utcnow()
        })

        return {
            "success": True, 
            "message": "Order cancelled & stock returned", 
            "refunded": update_data.get("paymentStatus") == "refunded",
            "refundId": update_data.get("refundId")
        }
    except Exception as e:
        return {"success": False, "message": str(e)}

@app.put("/api/fish-preorders/{preorder_id}/payment")
async def update_payment_status(preorder_id: str, payment_data: dict):
    try:
        result = fish_preorders_collection.update_one(
            {"_id": preorder_id},
            {"$set": payment_data}
        )
        if result.modified_count > 0:
            order = fish_preorders_collection.find_one({"_id": preorder_id})
            fisherman = order.get("fishermanName", "") if order else ""
            if fisherman:
                await fisherman_manager.send_to_user(fisherman, {
                    "type": "payment_update",
                    "preorderId": preorder_id,
                    "payment": payment_data
                })
            return {"success": True, "message": "Payment status updated successfully"}
        else:
            return {"success": False, "message": "Preorder not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating payment: {str(e)}"}

# Razorpay integration (real)
@app.post("/payments/create-order")
async def create_razorpay_order(payload: dict):
    try:
        key_id = os.getenv("RAZORPAY_KEY_ID")
        key_secret = os.getenv("RAZORPAY_KEY_SECRET")
        if not key_id or not key_secret:
            return {"success": False, "message": "Razorpay keys not configured"}
        
        booking_type = payload.get("bookingType", "fish") # fish | resort | activity
        booking_id = payload.get("bookingId") or payload.get("preorderId")
        
        if not booking_id:
            return {"success": False, "message": "Missing bookingId"}

        amount_paise = 0
        
        if booking_type == "fish":
            order = fish_preorders_collection.find_one({"_id": booking_id})
            if not order: return {"success": False, "message": "Preorder not found"}
            # Fetch listing for price
            listing = fish_listings_collection.find_one({"_id": order.get("listingId")})
            if not listing: return {"success": False, "message": "Listing not found"}
            amount_paise = int(round(float(listing.get("pricePerKg", 0)) * float(order.get("quantity", 0)) * 100))
        
        elif booking_type == "resort":
            booking = resort_bookings_collection.find_one({"_id": booking_id})
            if not booking: return {"success": False, "message": "Resort booking not found"}
            amount_paise = int(round(float(booking.get("totalPrice", 0)) * 100))
            
        elif booking_type == "activity":
            booking = activity_bookings_collection.find_one({"_id": booking_id})
            if not booking: return {"success": False, "message": "Activity booking not found"}
            amount_paise = int(round(float(booking.get("totalPrice", 0)) * 100))

        if amount_paise <= 0:
            return {"success": False, "message": "Invalid amount"}

        r = requests.post(
            "https://api.razorpay.com/v1/orders",
            auth=(key_id, key_secret),
            json={
                "amount": amount_paise,
                "currency": "INR",
                "receipt": booking_id,
                "payment_capture": 1
            },
            timeout=15
        )
        data = r.json()
        if r.status_code >= 400 or not data.get("id"):
            return {"success": False, "message": data.get("error", {}).get("description", "Failed to create Razorpay order")}
        
        # Update specific collection based on type
        update_data = {"paymentStatus": "created", "razorpay_order_id": data["id"], "amount_paise": amount_paise}
        if booking_type == "fish": fish_preorders_collection.update_one({"_id": booking_id}, {"$set": update_data})
        elif booking_type == "resort": resort_bookings_collection.update_one({"_id": booking_id}, {"$set": update_data})
        elif booking_type == "activity": activity_bookings_collection.update_one({"_id": booking_id}, {"$set": update_data})

        return {
            "success": True,
            "order": {"id": data["id"], "amount": amount_paise, "currency": "INR"},
            "key": key_id
        }
    except Exception as e:
        return {"success": False, "message": f"Razorpay order error: {str(e)}"}

@app.post("/payments/verify")
async def verify_razorpay_signature(payload: dict):
    try:
        key_secret = os.getenv("RAZORPAY_KEY_SECRET")
        if not key_secret:
            return {"success": False, "message": "Razorpay secret not configured"}
        
        booking_type = payload.get("bookingType", "fish")
        booking_id = payload.get("bookingId") or payload.get("preorderId")
        order_id = payload.get("razorpay_order_id")
        payment_id = payload.get("razorpay_payment_id")
        signature = payload.get("razorpay_signature")
        
        if not (booking_id and order_id and payment_id and signature):
            return {"success": False, "message": "Missing verification data"}
        
        body = f"{order_id}|{payment_id}".encode()
        expected = hmac.new(key_secret.encode(), body, hashlib.sha256).hexdigest()
        if expected != signature:
            return {"success": False, "message": "Signature mismatch"}
        
        update_data = {"paymentStatus": "paid", "razorpay_payment_id": payment_id, "razorpay_order_id": order_id}
        
        if booking_type == "fish":
            fish_preorders_collection.update_one({"_id": booking_id}, {"$set": update_data})
            order = fish_preorders_collection.find_one({"_id": booking_id})
            fisherman = order.get("fishermanName", "") if order else ""
            if fisherman:
                await fisherman_manager.send_to_user(fisherman, {
                    "type": "payment_update",
                    "preorderId": booking_id,
                    "payment": {"paymentStatus": "paid", "razorpay_payment_id": payment_id}
                })
        elif booking_type == "resort":
            resort_bookings_collection.update_one({"_id": booking_id}, {"$set": update_data})
        elif booking_type == "activity":
            activity_bookings_collection.update_one({"_id": booking_id}, {"$set": update_data})
            
        return {"success": True}
    except Exception as e:
        return {"success": False, "message": f"Verification error: {str(e)}"}

def send_sms(phone: str, message: str):
    """
    Sends SMS using Twilio, Fast2SMS, or Textbelt (Free).
    Falls back to DB logging if all fail.
    """
    def normalize(phone_in: str) -> str:
        p = str(phone_in).strip().replace(" ", "").replace("-", "")
        if p.startswith("+"):
            return p
        if p.startswith("0") and len(p) == 11:
            p = p[1:]
        if len(p) == 10 and p.isdigit():
            return "+91" + p
        if len(p) == 12 and p.startswith("91") and p[2:].isdigit():
            return "+" + p
        return phone_in
    
    phone = normalize(phone)
    sid = os.getenv("TWILIO_ACCOUNT_SID")
    token = os.getenv("TWILIO_AUTH_TOKEN")
    from_num = os.getenv("TWILIO_FROM_NUMBER")
    
    # 1. Try Twilio (Primary)
    if sid and token and from_num and "your_twilio" not in sid:
        try:
            client = Client(sid, token)
            message_res = client.messages.create(
                body=message,
                from_=from_num,
                to=phone
            )
            print(f"✅ Twilio SMS sent: {message_res.sid}")
            return {"success": True, "provider": "twilio", "sid": message_res.sid}
        except Exception as e:
            print(f"❌ Twilio Error: {str(e)}")
            
    # 2. Try Fast2SMS (Fallback 1)
    fast2sms_key = os.getenv("FAST2SMS_API_KEY")
    if fast2sms_key and "your_fast2sms" not in fast2sms_key:
        try:
            clean_phone = phone.replace('+', '').replace(' ', '').replace('-', '')
            if not clean_phone.startswith('91') and len(clean_phone) == 10:
                clean_phone = f"91{clean_phone}"
                
            url = "https://www.fast2sms.com/dev/bulkV2"
            payload = {
                "route": "q",
                "message": message[:160],
                "flash": "0",
                "numbers": [clean_phone]
            }
            headers = {
                'authorization': fast2sms_key,
                'Content-Type': 'application/json'
            }
            r = requests.post(url, json=payload, headers=headers, timeout=10)
            res = r.json()
            if res.get('return'):
                print(f"✅ Fast2SMS sent: {res.get('message_id')}")
                return {"success": True, "provider": "fast2sms", "message_id": res.get('message_id')}
        except Exception as e:
            print(f"❌ Fast2SMS Error: {str(e)}")

    # 3. Try Textbelt (Free - 1 per day, Fallback 2)
    try:
        r = requests.post('https://textbelt.com/text', {
            'phone': phone,
            'message': message,
            'key': 'textbelt',
        }, timeout=10)
        res = r.json()
        if res.get('success'):
            print(f"✅ Textbelt (Free) sent: {res.get('textId')}")
            return {"success": True, "provider": "textbelt", "id": res.get('textId')}
    except Exception as e:
        print(f"❌ Textbelt Error: {str(e)}")

    # 4. FINAL FALLBACK: Mock / Dashboard Notification (Always succeeds)
    # This stores the SMS in the database so the frontend can display it as a notification
    try:
        log_entry = {
            "phone": phone,
            "message": message,
            "timestamp": datetime.datetime.utcnow(),
            "status": "stored_in_dashboard",
            "type": "emergency_alert" if "DANGER" in message or "Risk High" in message else "info"
        }
        sms_logs_collection.insert_one(log_entry)
        print(f"📡 AI SMART ALERT - Saved to Dashboard: {message}")
        return {
            "success": True, 
            "provider": "dashboard_notification", 
            "message": "SMS delivery simulated. View in Dashboard as provider keys are not yet configured.",
            "phone": phone
        }
    except Exception as e:
        print(f"❌ DB Log Error: {str(e)}")

    return {"success": False, "message": "All methods failed"}

@app.post("/api/sms/sea-condition")
async def sms_sea_condition(payload: dict):
    try:
        phone = payload.get("phone")
        beach = payload.get("beachName")
        lat = payload.get("lat")
        lon = payload.get("lon")
        if not phone:
            return {"success": False, "message": "Phone required"}
        if beach and not (lat and lon):
            for b in BEACH_POINTS:
                if b["name"].lower() == str(beach).lower():
                    lat = b["lat"]
                    lon = b["lon"]
                    break
        if not (lat and lon):
            lat = BEACH_POINTS[0]["lat"]
            lon = BEACH_POINTS[0]["lon"]
        temp = None
        wind = None
        rain = None
        status = None
        try:
            r = requests.get("http://127.0.0.1:8000/predict-live", params={"lat": lat, "lon": lon}, timeout=10)
            if r.status_code < 300:
                d = r.json()
                temp = d.get("temperature")
                wind = d.get("wind_mps")
                rain = d.get("rain")
                status = d.get("status")
        except Exception:
            pass
        score = await compute_risk_score(lat, lon)
        level = "High" if score >= 0.7 else "Medium" if score >= 0.4 else "Low"
        msg = f"Sea Condition: Temp {temp or '-'}°C, Wind {wind or '-'} m/s, Rain {rain or '-'} mm, Risk {level} ({score})."
        res = send_sms(phone, msg)
        return res
    except Exception as e:
        return {"success": False, "message": str(e)}

@app.get("/api/sms/logs")
async def get_sms_logs():
    """Retrieve history of sent SMS messages/notifications"""
    logs = list(sms_logs_collection.find().sort("timestamp", -1).limit(50))
    for log in logs:
        log["_id"] = str(log["_id"])
    return logs

@app.post("/api/fish-preorders/migrate/{username}")
async def migrate_fisherman_data(username: str, payload: dict):
    """Migrate data from a source username to the current user"""
    try:
        source = payload.get("source", "fisherman_user")
        print(f"Migrating data from '{source}' to '{username}'")
        
        # 1. Update listings
        listings_res = fish_listings_collection.update_many(
            {"fishermanName": source},
            {"$set": {"fishermanName": username}}
        )
        
        # 2. Update preorders
        preorders_res = fish_preorders_collection.update_many(
            {"fishermanName": source},
            {"$set": {"fishermanName": username}}
        )
        
        return {
            "success": True, 
            "message": f"Successfully migrated data for '{username}'",
            "listings_migrated": listings_res.modified_count,
            "preorders_migrated": preorders_res.modified_count
        }
    except Exception as e:
        return {"success": False, "message": str(e)}

@app.get("/api/fish-preorders")
async def list_fish_preorders(touristName: str = None):
    try:
        query = {} if not touristName else {"touristName": touristName}
        items = list(fish_preorders_collection.find(query))
        for it in items:
            it["_id"] = str(it["_id"])
        return items
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/fish-preorders/fisherman/{username}")
async def get_fisherman_preorders(username: str):
    try:
        print(f"=" * 50)
        print(f"Fetching preorders for fisherman: '{username}'")
        
        # First, let's see ALL preorders and their fishermanName fields
        all_preorders_raw = list(fish_preorders_collection.find())
        print(f"Total preorders in DB: {len(all_preorders_raw)}")
        for p in all_preorders_raw:
            fm_name = p.get("fishermanName", "NOT SET")
            listing_id = p.get("listingId", "NO LISTING ID")
            print(f"  - Preorder ID: {p['_id']}, fishermanName: '{fm_name}', listingId: '{listing_id}'")
        
        # Method 1: Try to find by fishermanName field (newer preorders)
        preorders_by_name = list(fish_preorders_collection.find({"fishermanName": username}))
        print(f"Found {len(preorders_by_name)} preorders by fishermanName = '{username}'")
        
        # Method 2: Also check by listingId (older preorders or fallback)
        all_listings = list(fish_listings_collection.find())
        print(f"Total listings in DB: {len(all_listings)}")
        listings = []
        for listing in all_listings:
            listing_fisherman = listing.get("fishermanName", "")
            print(f"  - Listing ID: {listing['_id']}, fishermanName: '{listing_fisherman}'")
            if listing_fisherman and listing_fisherman.lower() == username.lower():
                listings.append(listing)
        
        listing_ids = [str(listing["_id"]) for listing in listings]
        print(f"Found {len(listings)} listings for '{username}', IDs: {listing_ids}")
        
        # Get all preorders and filter by listingId
        preorders_by_listing = []
        
        for preorder in all_preorders_raw:
            preorder_listing_id = str(preorder.get("listingId", ""))
            print(f"Checking preorder {preorder['_id']}: listingId = '{preorder_listing_id}'")
            if preorder_listing_id in listing_ids:
                print(f"  -> MATCH! Adding to results")
                preorders_by_listing.append(preorder)
        
        print(f"Found {len(preorders_by_listing)} preorders by listingId match")
        
        # Combine both methods and remove duplicates
        all_preorders_dict = {}
        for p in preorders_by_name + preorders_by_listing:
            all_preorders_dict[str(p["_id"])] = p
        
        preorders = list(all_preorders_dict.values())
        print(f"Total unique preorders returned: {len(preorders)}")
        print(f"=" * 50)
        
        # Enrich preorders with fish name from listing
        for preorder in preorders:
            preorder["_id"] = str(preorder["_id"])
            preorder_listing_id = str(preorder.get("listingId", ""))
            for listing in listings:
                if str(listing["_id"]) == preorder_listing_id:
                    preorder["fishName"] = listing.get("fishName", "Unknown")
                    preorder["pricePerKg"] = listing.get("pricePerKg", 0)
                    break
        
        return preorders
    except Exception as e:
        print(f"Error in get_fisherman_preorders: {str(e)}")
        return {"error": str(e)}

@app.put("/api/fish-preorders/{preorder_id}/status")
async def update_preorder_status(preorder_id: str, status_data: dict):
    try:
        result = fish_preorders_collection.update_one(
            {"_id": preorder_id},
            {"$set": {"status": status_data.get("status"), "updatedAt": datetime.datetime.utcnow()}}
        )
        if result.modified_count > 0:
            return {"success": True, "message": "Order status updated successfully"}
        else:
            return {"success": False, "message": "Preorder not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating status: {str(e)}"}






























# Notifications API
@app.get("/api/notifications/{username}")
async def get_notifications(username: str):
    try:
        items = list(notifications_collection.find({"username": username}).sort("timestamp", -1).limit(30))
        for it in items:
            it["_id"] = str(it["_id"])
        return items
    except Exception as e:
        return {"error": str(e)}

@app.put("/api/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str):
    try:
        # Check if it's a timestamp string or ObjectId
        query = {"_id": notification_id}
        result = notifications_collection.update_one(query, {"$set": {"read": True}})
        if result.modified_count == 0:
             # Try with ObjectId
             try:
                 result = notifications_collection.update_one({"_id": ObjectId(notification_id)}, {"$set": {"read": True}})
             except: pass
        return {"success": True}
    except Exception as e:
        return {"success": False, "message": str(e)}

@app.delete("/api/notifications/{username}")
async def clear_notifications(username: str):
    try:
        notifications_collection.delete_many({"username": username})
        return {"success": True}
    except Exception as e:
        return {"success": False, "message": str(e)}

# Backend run cheyyaan: uvicorn main:app --reload
