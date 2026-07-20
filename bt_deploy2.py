import os, time, hashlib, requests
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

def main():
    print("Uploading upload.php via BT API...")
    php_code = """<?php
if (isset($_FILES['file']) && $_FILES['file']['error'] === UPLOAD_ERR_OK) {
    move_uploaded_file($_FILES['file']['tmp_name'], 'deploy.zip');
    echo "OK";
} else {
    echo "ERROR";
}
?>"""
    
    remote_php = "/www/wwwroot/zixilu.com/upload.php"
    bt_request("/files?action=SaveFileBody", {
        "path": remote_php,
        "data": php_code,
        "encoding": "utf-8"
    })
    
    print("Uploading deploy.zip via HTTP POST...")
    with open("deploy.zip", "rb") as f:
        r = requests.post("http://zixilu.com/upload.php", files={"file": f}, timeout=60)
        print("HTTP Upload result:", r.text)

    print("Adding crontab to unzip...")
    script_content = """#!/bin/bash
cd /www/wwwroot/zixilu.com
echo "Starting deploy..." > deploy_log.txt
ls -lh deploy.zip >> deploy_log.txt
unzip -o deploy.zip >> deploy_log.txt 2>&1
echo "Unzip finished, exit code $?" >> deploy_log.txt
rm -f deploy.zip upload.php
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
    
    cron_id = None
    if res_cron and "id" in res_cron:
        cron_id = res_cron["id"]
    elif res_cron and "insert_id" in res_cron:
        cron_id = res_cron["insert_id"]
        
    if cron_id is not None:
        print(f"Executing crontab {cron_id}...")
        bt_request("/crontab?action=StartTask", {"id": cron_id})
        
        print("Waiting 15 seconds for extraction...")
        time.sleep(15)
        
        bt_request("/crontab?action=DelCrontab", {"id": cron_id})

        res_log = bt_request("/files?action=GetFileBody", {"path": "/www/wwwroot/zixilu.com/deploy_log.txt"})
        if res_log and "data" in res_log:
            print("--- Deploy Log ---")
            print(res_log["data"])
            print("------------------")
    
    print("Deployment triggered successfully!")

if __name__ == "__main__":
    main()
