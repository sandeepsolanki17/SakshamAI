import asyncio
import json
import websockets
import logging

logger = logging.getLogger('websockets')
logger.setLevel(logging.DEBUG)
logger.addHandler(logging.StreamHandler())

async def test_ais():
    uri = "wss://stream.aisstream.io/v0/stream"
    subscription = {
        "APIKey": "6f2e5d3fccbd7ee59b98f17438a7184b43b37ac4",
        "BoundingBoxes": [
            [[24.0, 53.0], [29.0, 60.0]]
        ],
        "FilterMessageTypes": ["PositionReport"]
    }
    
    try:
        print(f"Connecting to {uri}...")
        extra_headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        async with websockets.connect(uri, additional_headers=extra_headers) as websocket:
            print("Connected! Sending subscription...")
            await websocket.send(json.dumps(subscription))
            print("Subscription sent! Listening for 1 message...")
            async for message in websocket:
                print("Received message:", message[:200])
                break
    except websockets.exceptions.InvalidStatus as e:
        print("Handshake failed with status code:", e.response.status_code)
        print("Response headers:")
        for name, value in e.response.headers.items():
            print(f"  {name}: {value}")
    except Exception as e:
        print("Error connecting to AISStream:", type(e), e)

if __name__ == "__main__":
    asyncio.run(test_ais())
