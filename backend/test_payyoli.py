import httpx
import json

async def test_payyoli():
    async with httpx.AsyncClient() as client:
        res = await client.get("http://localhost:8000/predict-live?lat=11.5333&lon=75.6667")
        print(json.dumps(res.json(), indent=2))

import asyncio
asyncio.run(test_payyoli())
