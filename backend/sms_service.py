from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import requests
import os
import datetime
from pydantic import BaseModel
from typing import Optional
from dotenv import load_dotenv
from twilio.rest import Client

# Load environment variables (from the current directory or backend folder)
env_path = os.path.join(os.path.dirname(__file__), '.env')
if os.path.exists(env_path):
    load_dotenv(dotenv_path=env_path)
else:
    load_dotenv() # Fallback to default

app = FastAPI(title="Coastal Safety SMS Service")

# CORS setup for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# SMS & WhatsApp Request Model
class MessageRequest(BaseModel):
    phone: str
    message: str
    location: str = ""
    priority: str = "NORMAL"

# --- SERVICE FUNCTIONS ---

async def send_whatsapp_any(phone: str, message: str):
    """Send WhatsApp message using Twilio WhatsApp API"""
    sid = os.getenv("TWILIO_ACCOUNT_SID")
    token = os.getenv("TWILIO_AUTH_TOKEN")
    # Twilio Sandbox number is usually this, but can be overridden in .env
    from_whatsapp = os.getenv("TWILIO_WHATSAPP_NUMBER", "whatsapp:+14155238886") 
    
    if sid and token and "your_" not in sid:
        try:
            # Normalize phone (must start with +91 for India)
            clean_digits = "".join(filter(str.isdigit, phone))
            if len(clean_digits) == 10:
                target = f"whatsapp:+91{clean_digits}"
            elif len(clean_digits) == 12 and clean_digits.startswith("91"):
                target = f"whatsapp:+{clean_digits}"
            else:
                target = f"whatsapp:+{clean_digits}"

            client = Client(sid, token)
            msg = client.messages.create(
                body=message,
                from_=from_whatsapp,
                to=target
            )
            print(f"✅ WhatsApp SUCCESS: {msg.sid} to {target}")
            return {"success": True, "provider": "whatsapp", "sid": msg.sid, "target": target}
        except Exception as e:
            print(f"❌ WhatsApp Error: {str(e)}")
            return {"success": False, "error": str(e)}
    
    # Mock fallback for WhatsApp
    print(f"\n--- MOCK WHATSAPP SENT ---")
    print(f"TO: {phone}")
    print(f"MESSAGE: {message}")
    print(f"--------------------------\n")
    return {"success": True, "provider": "mock_whatsapp", "message": "WhatsApp simulation successful (No Twilio keys)"}

async def send_sms_any(phone: str, message: str):
    """
    Send SMS using Fast2SMS (Primary for India), Twilio (Secondary), 
    or Virtual Dashboard (Fallback)
    """
    clean_digits = "".join(filter(str.isdigit, phone))
    if len(clean_digits) == 10:
        target_phone = f"91{clean_digits}"
    elif len(clean_digits) == 12 and clean_digits.startswith("91"):
        target_phone = clean_digits
    else:
        target_phone = clean_digits
        
    print(f"📡 Attempting to send SMS to {target_phone}...")

    # 1. Try Fast2SMS
    fast2sms_key = os.getenv("FAST2SMS_API_KEY")
    if fast2sms_key and "your_" not in fast2sms_key and len(fast2sms_key) > 10:
        try:
            delivery_phone = target_phone[-10:] 
            url = "https://www.fast2sms.com/dev/bulkV2"
            payload = {
                "route": "q",
                "message": message[:160],
                "numbers": delivery_phone
            }
            headers = {'authorization': fast2sms_key, 'Content-Type': 'application/json'}
            r = requests.post(url, json=payload, headers=headers, timeout=8)
            res = r.json()
            if res.get('return'):
                print(f"✅ Fast2SMS SUCCESS: {res.get('message')}")
                return {"success": True, "provider": "fast2sms", "phone": delivery_phone}
        except Exception as e:
            print(f"❌ Fast2SMS Exception: {str(e)}")
    
    # 2. Try Twilio SMS
    sid = os.getenv("TWILIO_ACCOUNT_SID")
    token = os.getenv("TWILIO_AUTH_TOKEN")
    from_num = os.getenv("TWILIO_FROM_NUMBER")
    
    if sid and token and from_num and "your_" not in sid:
        try:
            twilio_phone = f"+{target_phone}"
            client = Client(sid, token)
            message_res = client.messages.create(body=message, from_=from_num, to=twilio_phone)
            print(f"✅ Twilio SMS SUCCESS: {message_res.sid}")
            return {"success": True, "provider": "twilio_sms", "sid": message_res.sid}
        except Exception as e:
            print(f"❌ Twilio SMS Error: {str(e)}")

    # 3. Final Fallback
    timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"\n{'='*20} VIRTUAL SMS ALERT {'='*20}")
    print(f"[{timestamp}] TO {target_phone}: {message}")
    print(f"{'='*59}\n")
    return {"success": True, "provider": "virtual_dashboard", "phone": target_phone}

# --- API ENDPOINTS ---

@app.post("/send-sms-alert")
async def api_send_sms(data: MessageRequest):
    """Endpoint for SMS alerts"""
    return await send_sms_any(data.phone, data.message)

@app.post("/send-whatsapp")
async def api_send_whatsapp(data: MessageRequest):
    """Endpoint for WhatsApp alerts"""
    return await send_whatsapp_any(data.phone, data.message)

if __name__ == "__main__":
    import uvicorn
    # Changed to 8002 to avoid port conflict errors
    print("🚀 Coastal Safety Notification Service starting on port 8002...")
    uvicorn.run(app, host="0.0.0.0", port=8002)

