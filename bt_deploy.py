import os, time, hashlib, requests, base64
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
        r = requests.post(url, data=data, verify=False, timeout=60)
        return r.json()
    except Exception as e:
        print("Error:", e)
        return None

def main():
    print("Uploading deploy.zip to A6 Server...")
    zip_path = "deploy.zip"
    if not os.path.exists(zip_path):
        print("deploy.zip not found!")
        return

    with open(zip_path, 'rb') as f:
        zip_data = f.read()
    b64_zip = base64.b64encode(zip_data).decode('utf-8')
    
    remote_b64_path = "/www/wwwroot/zixilu.com/deploy_b64.txt"
    
    print("Creating empty file...")
    res_create = bt_request("/files?action=CreateFile", {"path": remote_b64_path})
    print("CreateFile response:", res_create)
    
    print("Saving file body (base64 encoded)...")
    res = bt_request("/files?action=SaveFileBody", {
        "path": remote_b64_path,
        "data": b64_zip,
        "encoding": "utf-8"
    })
    print("SaveFileBody response:", res)

    print("Adding crontab to decode and unzip...")
    script_content = """#!/bin/bash
cd /www/wwwroot/zixilu.com
echo "Starting deploy..." > deploy_log.txt
base64 -d deploy_b64.txt > deploy.zip
echo "Base64 decode finished, size:" >> deploy_log.txt
ls -lh deploy.zip >> deploy_log.txt
unzip -o deploy.zip >> deploy_log.txt 2>&1
echo "Unzip finished, exit code $?" >> deploy_log.txt
rm -f deploy_b64.txt deploy.zip
chown -R www:www /www/wwwroot/zixilu.com
"""
    cron_name = f"deploy_zixilu_{int(time.time())}"
    res_cron = bt_request("/crontab?action=AddCrontab", {
        "name": cron_name,
        "type": "day",
        "where1": "",
        "hour": "23",
        "minute": "59",
        "sName": "",
        "sBody": script_content,
        "backupTo": "localhost",
        "save": "",
        "urladdress": ""
    })
    print("AddCrontab response:", res_cron)
    
    cron_id = None
    if res_cron and "id" in res_cron:
        cron_id = res_cron["id"]
    elif res_cron and "insert_id" in res_cron:
        cron_id = res_cron["insert_id"]
        
    if cron_id is not None:
        print(f"Executing crontab {cron_id}...")
        res_exec = bt_request("/crontab?action=StartTask", {"id": cron_id})
        print("StartTask response:", res_exec)
        
        print("Waiting 15 seconds for extraction...")
        time.sleep(15)
        
        print("Deleting crontab...")
        res_del = bt_request("/crontab?action=DelCrontab", {"id": cron_id})
        print("DelCrontab response:", res_del)

        # Print the deployment log
        res_log = bt_request("/files?action=GetFileBody", {"path": "/www/wwwroot/zixilu.com/deploy_log.txt"})
        if res_log and "data" in res_log:
            print("--- Deploy Log ---")
            print(res_log["data"])
            print("------------------")
    
    print("Deployment triggered successfully!")

if __name__ == "__main__":
    main()
