import os, time, hashlib, requests
from dotenv import load_dotenv

load_dotenv()
BT_URL = os.environ.get("BTA6_PANEL_URL")
BT_KEY = os.environ.get("BTA6_API_KEY")

def upload_file(local_path, remote_dir):
    request_time = int(time.time())
    request_token = hashlib.md5((str(request_time) + hashlib.md5(BT_KEY.encode('utf-8')).hexdigest()).encode('utf-8')).hexdigest()
    
    url = f"{BT_URL.rstrip('/')}/files?action=upload"
    data = {
        'request_time': request_time,
        'request_token': request_token,
        'f_path': remote_dir,
        'f_name': os.path.basename(local_path)
    }
    
    with open(local_path, 'rb') as f:
        files = {'f_file': (os.path.basename(local_path), f, 'application/octet-stream')}
        print("Uploading...")
        r = requests.post(url, data=data, files=files, verify=False)
        print("Upload result:", r.text)

if __name__ == "__main__":
    upload_file('deploy.zip', '/www/wwwroot/zixilu.com')
