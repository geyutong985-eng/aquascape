"""Run in your own macOS Terminal. Never pass a key on the command line."""
import getpass
import os
from pathlib import Path
import stat
import sys
import warnings

if not sys.stdin.isatty() or len(sys.argv) != 1:
    sys.exit("请在 Mac 终端中直接运行，不要附加密钥或重定向输入。")
warnings.simplefilter("error", getpass.GetPassWarning)
os.umask(0o077)
base = Path.home() / ".config"
folder = base / "finscape"
for path in (base, folder):
    path.mkdir(mode=0o700, exist_ok=True)
    info = path.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o022:
        sys.exit("目录权限不安全或包含符号链接，已停止。")
if stat.S_IMODE(folder.stat().st_mode) != 0o700:
    sys.exit("finscape 目录需要权限 700。")
target = folder / "minimax.key"
if os.path.lexists(target):
    sys.exit("同名文件已存在，未覆盖。")
secret = getpass.getpass("粘贴 MiniMax API Key 后回车（不显示）：").strip()
if not 16 <= len(secret) <= 2048 or not all(33 <= ord(ch) <= 126 for ch in secret):
    sys.exit("格式不正确，未保存。")
fd = os.open(target, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
with os.fdopen(fd, "w") as output:
    output.write(secret)
print("已保存至 ~/.config/finscape/minimax.key，权限 600。")
