"""A6 宝塔 Go 项目（kidslab_analytics）部署：上传远程编译产物并重启服务。

用法：
  python bt_analytics_deploy.py inspect   # 查看远端目录、启动脚本、进程管理方式
  python bt_analytics_deploy.py deploy    # 上传 server/analytics/dist/kidslab-analytics 并重启
凭据全部读自 .env（A6_SSH_HOST/PORT/USER/PASSWORD），不硬编码。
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

APP_DIR = "/www/wwwroot/go/kidslab_analytics"
BIN_NAME = "kidslab_analytics"
LOCAL_BIN = os.path.join("server", "analytics", "dist", "kidslab-analytics")
PID_FILE = "/var/tmp/gopids/kidslab_analytics.pid"
START_SCRIPT = "/www/server/go_project/vhost/scripts/kidslab_analytics.sh"

# 该 Go 项目由宝塔用 nohup + PID 文件托管，没有 systemd 单元，
# 所以重启 = 按 PID 文件杀掉旧进程 → 重跑启动脚本。
# 注意：不能用 `pkill -f <二进制路径>`，本脚本的命令行里也含该路径，
# pkill 会连自己所在的 shell 一起杀掉（实测 exit -1 中断部署）。
RESTART_CMD = (
    f"OLD=$(cat {PID_FILE} 2>/dev/null || true); "
    "if [ -n \"$OLD\" ]; then kill \"$OLD\" 2>/dev/null || true; sleep 1; kill -9 \"$OLD\" 2>/dev/null || true; fi; "
    "sleep 1; "
    f"chown -R www:www {APP_DIR} 2>/dev/null || true; "
    f"su -s /bin/bash www -c 'bash {START_SCRIPT}'; "
    "sleep 2; true"
)

INSPECT_CMD = (
    f"echo '=== dir ==='; ls -l {APP_DIR}; "
    "echo '=== scripts ==='; ls -l /www/server/go_project/vhost/scripts/ 2>/dev/null | head -20; "
    "echo '=== app script ==='; cat /www/server/go_project/vhost/scripts/kidslab_analytics.sh 2>/dev/null; "
    "echo '=== systemd ==='; systemctl list-units --type=service --all 2>/dev/null | grep -i kidslab; "
    "echo '=== process ==='; ps aux | grep -i kidslab | grep -v grep"
)


def connect() -> paramiko.SSHClient:
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    client.connect(HOST, port=PORT, username=USER, password=PASSWORD, timeout=30)
    return client


def run(client, script: str, timeout: int = 300) -> int:
    print(f"$ {script}")
    stdin, stdout, stderr = client.exec_command(script, timeout=timeout)
    out = stdout.read().decode("utf-8", "replace")
    err = stderr.read().decode("utf-8", "replace")
    code = stdout.channel.recv_exit_status()
    if out.strip():
        print(out)
    if err.strip():
        print("STDERR:", err)
    print(f"exit={code}")
    return code


def inspect(client) -> int:
    return run(client, INSPECT_CMD)


def deploy(client, restart_cmd: str) -> int:
    if not os.path.isfile(LOCAL_BIN):
        sys.exit(f"本地产物不存在：{LOCAL_BIN}，请先远程编译并回捞")

    tmp = f"{APP_DIR}/{BIN_NAME}.new"
    sftp = client.open_sftp()
    print(f"上传 {LOCAL_BIN} -> {tmp} ...")
    sftp.put(LOCAL_BIN, tmp)
    size = sftp.stat(tmp).st_size
    sftp.close()
    print(f"远端临时文件大小: {size} 字节")

    script = (
        "set -e; "
        f"cd {APP_DIR} && "
        f"sha256sum {BIN_NAME}.new && "
        f"cp -f {BIN_NAME} {BIN_NAME}.prev 2>/dev/null || true; "
        f"chmod 755 {BIN_NAME}.new && "
        f"mv -f {BIN_NAME}.new {BIN_NAME} && "
        f"chown www:www {BIN_NAME} && "
        f"ls -l {BIN_NAME} && sha256sum {BIN_NAME} && "
        f"echo '=== restart ===' && {restart_cmd} && "
        "echo '=== process ===' && ps aux | grep -i kidslab | grep -v grep && "
        "echo '=== health ===' && curl -s -o /dev/null -w 'healthz=%{http_code}\\n' http://127.0.0.1:20880/healthz && "
        "curl -s -o /dev/null -w 'login=%{http_code}\\n' http://127.0.0.1:20880/login && "
        "echo '=== admin password (一次性) ===' && grep -a '初始管理员密码' /www/wwwlogs/go/kidslab_analytics.log | tail -2; "
        "echo '=== log tail ===' && tail -20 /www/wwwlogs/go/kidslab_analytics.log"
    )
    return run(client, script)


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "inspect"
    restart_cmd = os.environ.get("A6_ANALYTICS_RESTART", RESTART_CMD)
    client = connect()
    try:
        if mode == "inspect":
            sys.exit(inspect(client))
        elif mode == "deploy":
            sys.exit(deploy(client, restart_cmd))
        else:
            sys.exit(f"未知模式：{mode}")
    finally:
        client.close()


if __name__ == "__main__":
    main()
