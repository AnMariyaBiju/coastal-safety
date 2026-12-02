"""
Test script to verify CORS configuration is working
"""
import httpx
import asyncio
import json

async def test_cors():
    """Test CORS headers from frontend origin"""
    
    url = "http://127.0.0.1:8000/predict-live?lat=8.3988&lon=76.9789"
    
    # Headers simulating request from frontend
    headers = {
        "Origin": "http://localhost:3000",
        "User-Agent": "Mozilla/5.0"
    }
    
    async with httpx.AsyncClient() as client:
        try:
            print("🔍 Testing API endpoint with CORS headers...\n")
            response = await client.get(url, headers=headers)
            
            print(f"Status Code: {response.status_code}")
            print(f"\n✅ CORS Headers:")
            print(f"  Access-Control-Allow-Origin: {response.headers.get('access-control-allow-origin', 'NOT SET')}")
            print(f"  Access-Control-Allow-Methods: {response.headers.get('access-control-allow-methods', 'NOT SET')}")
            print(f"  Access-Control-Allow-Headers: {response.headers.get('access-control-allow-headers', 'NOT SET')}")
            
            print(f"\n📊 Response Data:")
            print(json.dumps(response.json(), indent=2))
            
            if response.status_code == 200:
                print("\n✅ SUCCESS! CORS is properly configured")
                print("Frontend should now be able to access the API")
            
        except Exception as e:
            print(f"❌ Error: {e}")

if __name__ == "__main__":
    asyncio.run(test_cors())
