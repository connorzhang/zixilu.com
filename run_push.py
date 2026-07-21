import os
import subprocess
from dotenv import load_dotenv

load_dotenv()
ppk = os.environ.get('GITHUB_PPK')
env = os.environ.copy()
env['GIT_SSH_COMMAND'] = f'plink -batch -i "{ppk}"'

r = subprocess.run(['git', 'push', 'origin', 'main'], env=env, capture_output=True)
with open('push_out.txt', 'wb') as f:
    f.write(r.stdout)
    f.write(r.stderr)
print(f'Exit code: {r.returncode}')
