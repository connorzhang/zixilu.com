import os
import time
import hashlib
import json
import urllib.request
import urllib.parse
import ssl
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
    encoded_data = urllib.parse.urlencode(data).encode('utf-8')
    req = urllib.request.Request(url, data=encoded_data)
    context = ssl._create_unverified_context()
    try:
        response = urllib.request.urlopen(req, context=context)
        return json.loads(response.read().decode('utf-8'))
    except Exception as e:
        return {"status": False, "msg": str(e)}

res = bt_request("/files?action=GetFileBody", {"path": "/www/wwwroot/zixilu.com/courseware/index.json"})
if res.get("status") is not False and "data" in res:
    try:
        j = json.loads(res["data"])
        print("Server courses count:", len(j.get("courses", [])))
    except:
        print("Failed to parse JSON")
else:
    print("Failed to get file:", res)

res_zip = bt_request("/files?action=GetFileBody", {"path": "/www/wwwroot/zixilu.com/deploy.zip"})
print("Does deploy.zip exist on server?", res_zip.get("status") is not False)
