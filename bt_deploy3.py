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
        r = requests.post(url, data=data, verify=False, timeout=30)
        return r.json()
    except Exception as e:
        print("Error:", e)
        return None

def main():
    print("Chunking deploy.zip...")
    with open("deploy.zip", "rb") as f:
        zip_data = f.read()
    
    b64_zip = base64.b64encode(zip_data).decode('utf-8')
    chunk_size = 500 * 1024 # 500 KB of base64 string
    chunks = [b64_zip[i:i+chunk_size] for i in range(0, len(b64_zip), chunk_size)]
    
    print(f"Total chunks: {len(chunks)}")
    
    remote_dir = "/www/wwwroot/zixilu.com"
    
    for i, chunk in enumerate(chunks):
        chunk_path = f"{remote_dir}/deploy_chunk_{i:03d}.b64"
        print(f"Uploading chunk {i+1}/{len(chunks)} to {chunk_path}...")
        bt_request("/files?action=SaveFileBody", {
            "path": chunk_path,
            "data": chunk,
            "encoding": "utf-8"
        })
    
    print("Adding crontab to merge and unzip...")
    script_content = f"""#!/bin/bash
cd {remote_dir}
echo "Starting deploy..." > deploy_log.txt
cat deploy_chunk_*.b64 > deploy_all.b64
python3 -c "import base64; open('deploy.zip', 'wb').write(base64.b64decode(open('deploy_all.b64', 'r').read()))"
echo "Merge finished, zip size:" >> deploy_log.txt
ls -lh deploy.zip >> deploy_log.txt
unzip -o deploy.zip >> deploy_log.txt 2>&1
echo "Unzip finished, exit code $?" >> deploy_log.txt
rm -f deploy_chunk_*.b64 deploy_all.b64 deploy.zip
chown -R www:www {remote_dir}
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

        res_log = bt_request("/files?action=GetFileBody", {"path": f"{remote_dir}/deploy_log.txt"})
        if res_log and "data" in res_log:
            print("--- Deploy Log ---")
            print(res_log["data"])
            print("------------------")
    
    print("Deployment triggered successfully!")

if __name__ == "__main__":
    main()
