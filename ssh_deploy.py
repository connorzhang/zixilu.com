import os
import paramiko
from dotenv import load_dotenv

load_dotenv()

host = os.environ.get('A6_SSH_HOST')
port = int(os.environ.get('A6_SSH_PORT', 22))
username = os.environ.get('A6_SSH_USER')
password = os.environ.get('A6_SSH_PASSWORD')

print("Connecting to A6 server via SSH...")
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(host, port=port, username=username, password=password)

print("Opening SFTP session...")
sftp = ssh.open_sftp()

remote_zip = "/www/wwwroot/zixilu.com/deploy.zip"
local_zip = "deploy.zip"

print(f"Uploading {local_zip} to {remote_zip}...")
sftp.put(local_zip, remote_zip)

print("Unzipping on server...")
stdin, stdout, stderr = ssh.exec_command("cd /www/wwwroot/zixilu.com && unzip -o deploy.zip && rm -f deploy.zip && chown -R www:www /www/wwwroot/zixilu.com")

exit_status = stdout.channel.recv_exit_status()
if exit_status == 0:
    print("Unzip successful!")
else:
    print("Unzip failed!")
    print("Error:", stderr.read().decode())

sftp.close()
ssh.close()
print("Deployment via SSH finished.")
