"""A6 宝塔 Go 项目（kidslab_analytics）部署：上传远程编译产物并重启服务。

用法：
  python bt_analytics_deploy.py inspect   # 查看远端目录、启动脚本、进程管理方式
  python bt_analytics_deploy.py deploy    # 上传 server/analytics/dist/kidslab-analytics 并重启
  python bt_analytics_deploy.py stats     # 只读统计：读懂埋点库里的数据构成
  python bt_analytics_deploy.py access    # 只读：看站点 nginx 日志，判断真人与自动化占比
  python bt_analytics_deploy.py clean     # 备份 kidslab_events.db 后清空 events 表（保留 visit_counts/users）
                                          # 破坏性操作，必须先设 A6_ANALYTICS_CLEAN_CONFIRM=YES；否则只做只读预检
凭据全部读自 .env（A6_SSH_HOST/PORT/USER/PASSWORD），不硬编码。
"""
import os
import sys
import time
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

DB_PATH = f"{APP_DIR}/kidslab_events.db"

# 只读统计脚本：上传到 /tmp 后用 python3 跑（不写库、不改文件）。
STATS_PY = r'''
import sqlite3, datetime, sys
db = sqlite3.connect("file:%s?mode=ro" % sys.argv[1], uri=True)
q = lambda s: db.execute(s).fetchall()
hs = lambda t: datetime.datetime.fromtimestamp(t).strftime("%Y-%m-%d %H:%M") if t else None
print("[events] total =", q("SELECT COUNT(*) FROM events")[0][0])
print("[events] ts range =", hs(q("SELECT MIN(ts) FROM events")[0][0]), "->", hs(q("SELECT MAX(ts) FROM events")[0][0]))
print("[events] devices =", q("SELECT COUNT(DISTINCT device) FROM events")[0][0],
      "| sessions =", q("SELECT COUNT(DISTINCT session) FROM events")[0][0],
      "| courses =", q("SELECT COUNT(DISTINCT course) FROM events")[0][0])
print("[events] by name =", q("SELECT name, COUNT(*) FROM events GROUP BY name ORDER BY 2 DESC LIMIT 10"))
print("[events] by hour =", q("SELECT strftime('%Y-%m-%d %H', ts, 'unixepoch', 'localtime') h, COUNT(*) FROM events GROUP BY h ORDER BY h LIMIT 30"))
print("[events] top courses =", q("SELECT course, COUNT(*) FROM events GROUP BY course ORDER BY 2 DESC LIMIT 8"))
print("[events] top devices =", q("SELECT device, COUNT(*) FROM events GROUP BY device ORDER BY 2 DESC LIMIT 8"))
print("[events] 事件数分布(device->事件数: 设备个数) =", q("SELECT c AS events_per_device, COUNT(*) AS devices FROM (SELECT device, COUNT(*) c FROM events GROUP BY device) GROUP BY c ORDER BY c DESC LIMIT 12"))
print("[events] 疑似自动化设备(>=20 事件) =", q("SELECT (SELECT COUNT(*) FROM (SELECT device FROM events GROUP BY device HAVING COUNT(*)>=20)) AS devs, (SELECT COUNT(*) FROM (SELECT device FROM events GROUP BY device HAVING COUNT(*)>=20) t JOIN events e ON e.device=t.device) AS evs"))
print("[events] enter 分布 =", q("SELECT course, COUNT(*) FROM events WHERE name='enter' GROUP BY course ORDER BY 2 DESC LIMIT 10"))
print("[events] lang =", q("SELECT lang, COUNT(*) FROM events GROUP BY lang ORDER BY 2 DESC"))
print("[events] pointer =", q("SELECT pointer, COUNT(*) FROM events GROUP BY pointer ORDER BY 2 DESC"))
print("[events] enter.first =", q("SELECT first, COUNT(*) FROM events WHERE name='enter' GROUP BY first"))
print("[events] enter.visits =", q("SELECT visits, COUNT(*) FROM events WHERE name='enter' GROUP BY visits ORDER BY visits LIMIT 12"))
print("[events] lang x pointer =", q("SELECT lang, pointer, COUNT(*) FROM events GROUP BY lang, pointer ORDER BY 3 DESC"))
print("[events] course='smoke' =", q("SELECT COUNT(*) FROM events WHERE course='smoke'"))
print("[events] device 长度分布 =", q("SELECT LENGTH(device) l, COUNT(DISTINCT device) FROM events GROUP BY l"))
print("[events] 单进程跨课件数(device->课件数: 设备数) =", q("SELECT c AS courses_per_device, COUNT(*) AS devices FROM (SELECT device, COUNT(DISTINCT course) c FROM events GROUP BY device) GROUP BY c ORDER BY c DESC LIMIT 12"))
print("[sample] 最近 12 行 =", q("SELECT ts, name, course, device, lang, pointer FROM events ORDER BY ts DESC LIMIT 12"))
print("[sample] e053a099 全部事件 =", q("SELECT ts, name, course, stage FROM events WHERE device='e053a099' ORDER BY ts"))
print("[sample] 41事件设备的秒级跨度 =", q("SELECT device, MIN(ts) mn, MAX(ts) mx, MAX(ts)-MIN(ts) span_s, COUNT(*) FROM events GROUP BY device HAVING COUNT(*)=41 LIMIT 10"))
print("[sample] 每秒 enter 峰值 =", q("SELECT ts, COUNT(*) c FROM events WHERE name='enter' GROUP BY ts ORDER BY c DESC LIMIT 8"))
print("[sample] country =", q("SELECT country, COUNT(*) FROM events GROUP BY country ORDER BY 2 DESC LIMIT 10"))
print("[sample] 每分钟事件数分布(top) =", q("SELECT c AS per_min, COUNT(*) AS minutes FROM (SELECT ts/60 m, COUNT(*) c FROM events GROUP BY m) GROUP BY c ORDER BY c DESC LIMIT 10"))
print("[sample] 活跃分钟数 =", q("SELECT COUNT(*) FROM (SELECT ts/60 m FROM events GROUP BY m)"))
print("[sample] 每小时 lang =", q("SELECT strftime('%Y-%m-%d %H', ts, 'unixepoch', 'localtime') h, lang, COUNT(*) FROM events GROUP BY h, lang ORDER BY h LIMIT 40"))
print("[visits] pv/uv =", q("SELECT site_pv, site_uv FROM visit_counts"))
print("[users] =", q("SELECT username, is_admin, created_at FROM users"))
'''

# 备份 + 清空 events（保留 visit_counts / users）。
# 先用 sqlite 在线备份 API 做一致性快照（对 WAL、并发写入安全），成功后才 DELETE + VACUUM，
# 因此备份失败时不会动到原库。破坏性操作，由 clean() 的确认闸门兜底。
CLEAN_PY = r'''
import sqlite3, sys, os
db, bak = sys.argv[1], sys.argv[2]
src = sqlite3.connect(db)
src.execute("PRAGMA busy_timeout=30000")
print("[before] events =", src.execute("SELECT COUNT(*) FROM events").fetchone()[0])
print("[before] visit_counts =", src.execute("SELECT * FROM visit_counts").fetchall())
print("[before] users =", src.execute("SELECT username, is_admin FROM users").fetchall())
bck = sqlite3.connect(bak)
with bck:
    src.backup(bck)          # 一致性快照；抛异常则不会继续 DELETE
bck.close()
print("[backup]", bak, os.path.getsize(bak), "bytes")
cur = src.execute("DELETE FROM events")
print("[delete] events removed =", cur.rowcount)
src.commit()
src.execute("VACUUM")
src.commit()
print("[after] events =", src.execute("SELECT COUNT(*) FROM events").fetchone()[0])
print("[after] visit_counts =", src.execute("SELECT * FROM visit_counts").fetchall())
print("[after] users =", src.execute("SELECT username, is_admin FROM users").fetchall())
src.close()
'''


def stats(client) -> int:
    remote = "/tmp/kla_stats.py"
    sftp = client.open_sftp()
    with sftp.open(remote, "w") as f:
        f.write(STATS_PY)
    sftp.close()
    script = (
        f"for P in python3 /www/server/panel/pyenv/bin/python3 /usr/bin/python3; do "
        f"if command -v $P >/dev/null 2>&1 || [ -x $P ]; then echo \"# python: $P\"; "
        f"$P {remote} {DB_PATH}; exit 0; fi; done; echo 'NO_PYTHON3'; rm -f {remote}"
    )
    code = run(client, script)
    run(client, f"rm -f {remote}")
    return code


def clean(client) -> int:
    """备份 kidslab_events.db 的一致性快照后清空 events 表（保留 visit_counts / users）。"""
    ts = time.strftime("%Y%m%d-%H%M%S")
    bak = f"{DB_PATH}.bak-{ts}"
    if os.environ.get("A6_ANALYTICS_CLEAN_CONFIRM") != "YES":
        print("*** 干跑（只读预检）*** 未设置 A6_ANALYTICS_CLEAN_CONFIRM=YES，不会改动生产库。")
        print(f"计划：一致性备份 {DB_PATH} -> {bak}，再 DELETE FROM events + VACUUM；保留 visit_counts 与 users。")
        return stats(client)

    remote = "/tmp/kla_clean.py"
    sftp = client.open_sftp()
    with sftp.open(remote, "w") as f:
        f.write(CLEAN_PY)
    sftp.close()
    script = (
        f"for P in python3 /www/server/panel/pyenv/bin/python3 /usr/bin/python3; do "
        f"if command -v $P >/dev/null 2>&1 || [ -x $P ]; then echo \"# python: $P\"; "
        f"$P {remote} {DB_PATH} {bak}; exit 0; fi; done; echo 'NO_PYTHON3'"
    )
    code = run(client, script)
    run(client, f"ls -l {DB_PATH} {bak}; rm -f {remote}")
    return code


INSPECT_CMD = (
    f"echo '=== dir ==='; ls -l {APP_DIR}; "
    "echo '=== scripts ==='; ls -l /www/server/go_project/vhost/scripts/ 2>/dev/null | head -20; "
    "echo '=== app script ==='; cat /www/server/go_project/vhost/scripts/kidslab_analytics.sh 2>/dev/null; "
    "echo '=== systemd ==='; systemctl list-units --type=service --all 2>/dev/null | grep -i kidslab; "
    "echo '=== process ==='; ps aux | grep -i kidslab | grep -v grep"
)

# 只读：看站点 nginx 访问日志，判断「课件埋点」是真人还是自动化（读日志，不改任何东西）。
ACCESS_CMD = (
    "echo '=== logs dir ==='; ls -l /www/wwwlogs/ | grep -i -E 'zixilu|rry' ; "
    "L=/www/wwwlogs/zixilu.com.log; D=$(date '+%d/%b/%Y'); "
    "echo '=== 今日总请求 / 去重 IP ==='; grep \"$D\" $L 2>/dev/null | wc -l; "
    "grep \"$D\" $L 2>/dev/null | awk '{print $1}' | sort -u | wc -l; "
    "echo '=== 今日 top IP ==='; grep \"$D\" $L 2>/dev/null | awk '{print $1}' | sort | uniq -c | sort -rn | head -15; "
    "echo '=== 今日 courseware 请求数 ==='; grep \"$D\" $L 2>/dev/null | grep -c '/courseware/'; "
    "echo '=== 今日 courseware top IP ==='; grep \"$D\" $L 2>/dev/null | grep '/courseware/' | awk '{print $1}' | sort | uniq -c | sort -rn | head -15; "
    "echo '=== 今日 courseware 非 127.0.0.1 请求数 ==='; grep \"$D\" $L 2>/dev/null | grep '/courseware/' | grep -vc '^127.0.0.1'"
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
        elif mode == "stats":
            sys.exit(stats(client))
        elif mode == "access":
            sys.exit(run(client, ACCESS_CMD))
        elif mode == "clean":
            sys.exit(clean(client))
        elif mode == "deploy":
            sys.exit(deploy(client, restart_cmd))
        else:
            sys.exit(f"未知模式：{mode}")
    finally:
        client.close()


if __name__ == "__main__":
    main()
