import httpx
import asyncio

async def test_predict():
    # Thumpoly Beach coordinates
    lat = 9.4881
    lon = 76.3688
    
    print(f"Testing predict-live for Thumpoly Beach: lat={lat}, lon={lon}")
    print()
    
    # Call our local API
    url = f"http://127.0.0.1:8000/predict-live?lat={lat}&lon={lon}&location_name=Thumpoly%20Beach"
    
    print("Calling predict-live endpoint...")
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(url)
            data = response.json()
            
            print("\n=== API RESPONSE ===")
            print(f"Status: {data.get('status')}")
            print(f"Temperature: {data.get('temperature')}°C")
            print(f"Precipitation Probability: {data.get('precipitation_probability')}%")
            print(f"Rain: {data.get('rain')}mm")
            print(f"Wind: {data.get('wind_kmh')} km/h")
            print(f"Wave: {data.get('wave')}m")
            print(f"Source: {data.get('source')}")
            
    except Exception as e:
        print(f"Error calling API: {e}")
        print("\nNote: Make sure the backend server is running on port 8000!")
        print("Start it with: uvicorn main:app --reload")

if __name__ == "__main__":
    asyncio.run(test_predict())
