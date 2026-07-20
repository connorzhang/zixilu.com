import os, time, hashlib, requests, json
from dotenv import load_dotenv

load_dotenv()
BT_URL = os.environ.get("BTA6_PANEL_URL")
BT_KEY = os.environ.get("BTA6_API_KEY")

def bt_request(endpoint, data):
    request_time = int(time.time())
    request_token = hashlib.md5((str(request_time) + hashlib.md5(BT_KEY.encode('utf-8')).hexdigest()).encode('utf-8')).hexdigest()
    data['request_time'] = request_time
    data['request_token'] = request_token
    url = f"{BT_URL.rstrip('/')}{endpoint}"
    try:
        r = requests.post(url, data=data, verify=False, timeout=30)
        return r.json()
    except Exception as e:
        print("Error:", e)
        return None

res = bt_request("/files?action=GetFileBody", {"path": "/www/wwwroot/zixilu.com/deploy.zip"})
if res and "data" in res:
    print("Size of deploy.zip on server:", len(res["data"]))
else:
    print("deploy.zip not found or error:", res)
