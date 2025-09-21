import requests

url = "http://127.0.0.1:5000/predict_landform"
data = {
    "G04a_002": 10,
    "G04a_003": 5,
    "G04a_004": 3,
    "G04a_006": 0,
    "G04a_010": 2,
    "updown": 2,
    "dist_to_river": 100
}

resp = requests.post(url, json=data)
print(resp.json())
