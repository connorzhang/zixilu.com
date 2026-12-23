"""通过 SSH/SFTP 把本地 deploy.zip 上传到 A6 并解压覆盖站点根。

宝塔面板的 /files?action=SaveFileBody 只能编辑已存在的文件，无法创建新文件，
因此改用 SFTP 直传 + 远端 unzip。凭据全部读自 .env。
"""
import os
import sys
import paramiko
from dotenv import load_dotenv

load_dotenv()

HOST = os.environ["A6_SSH_HOST"]
PORT = int(os.environ["A6_SSH_PORT"])
USER = os.environ["A6_SSH_USER"]
PASSWORD = os.environ["A6_SSH_PASSWORD"]
REMOTE_DIR = "/www/wwwroot/zixilu.com"
LOCAL_ZIP = "deploy.zip"


def main():
    if not os.path.isfile(LOCAL_ZIP):
        sys.exit("deploy.zip 不存在，请先在远端打包并回捞")

    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    client.connect(HOST, port=PORT, username=USER, password=PASSWORD, timeout=30)
    try:
        sftp = client.open_sftp()
        remote_zip = f"{REMOTE_DIR}/deploy.zip"
        print(f"上传 {LOCAL_ZIP} -> {remote_zip} ...")
        sftp.put(LOCAL_ZIP, remote_zip)
        size = sftp.stat(remote_zip).st_size
        print(f"远端 deploy.zip 大小: {size} 字节")
        sftp.close()

        script = (
            f"cd {REMOTE_DIR} && "
            "rm -f deploy_chunk_*.b64 deploy_all.b64 _probe.txt upload.php && "
            "echo '=== deploy start ===' && "
            "unzip -o deploy.zip | tail -3 && "
            "chown -R www:www . 2>/dev/null; rm -f deploy.zip && "
            "echo '=== verify ===' && "
            "ls -l index.html sw.js && "
            "echo -n 'visits-tag: ' && grep -c data-zixilu-visits index.html && "
            "echo -n 'endpoint: ' && grep -o 'cl-api\\.rry\\.net' index.html | head -1 && "
            "echo -n 'thirdparty-hits: ' && grep -ric 'vercount\\|talkincode' index.html sw.js | paste -sd, && "
            "echo '=== deploy done ==='"
        )
        print("执行远端解压与验证...")
        stdin, stdout, stderr = client.exec_command(script, timeout=300)
        out = stdout.read().decode("utf-8", "replace")
        err = stderr.read().decode("utf-8", "replace")
        code = stdout.channel.recv_exit_status()
        print(out)
        if err.strip():
            print("STDERR:", err)
        print(f"exit={code}")
    finally:
        client.close()


if __name__ == "__main__":
    main()
