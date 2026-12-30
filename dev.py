import os
from pathlib import Path
import signal
import subprocess
import sys
import threading

ROOT = Path(__file__).resolve().parent
BACKEND_DIR = ROOT / "backend"
FRONTEND_DIR = ROOT / "frontend"
VENV_PYTHON = ROOT / ".venv" / "Scripts" / "python.exe"


def stream_output(proc: subprocess.Popen, prefix: str) -> None:
    if not proc.stdout:
        return
    for line in iter(proc.stdout.readline, ""):
        if not line:
            break
        print(f"[{prefix}] {line}", end="", flush=True)


def main() -> int:
    python_exe = str(VENV_PYTHON if VENV_PYTHON.exists() else sys.executable)
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"

    print("==============================================")
    print("  Karda — Starting Backend + Frontend")
    print("  Backend API : http://127.0.0.1:5001")
    print("  Web App     : http://127.0.0.1:5173")
    print("  Press Ctrl+C to stop both servers.")
    print("==============================================", flush=True)

    backend = subprocess.Popen(
        [python_exe, "run.py"],
        cwd=str(BACKEND_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )

    frontend = subprocess.Popen(
        [npm_cmd, "run", "dev", "--", "--host", "127.0.0.1", "--port", "5173"],
        cwd=str(FRONTEND_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )

    t1 = threading.Thread(target=stream_output, args=(backend, "BACKEND"), daemon=True)
    t2 = threading.Thread(target=stream_output, args=(frontend, "FRONTEND"), daemon=True)
    t1.start()
    t2.start()

    def shutdown(*_args) -> None:
        print("\nStopping Backend and Frontend...", flush=True)
        for proc in (frontend, backend):
            if proc.poll() is None:
                try:
                    proc.terminate()
                except Exception:
                    pass
        for proc in (frontend, backend):
            try:
                proc.wait(timeout=5)
            except Exception:
                try:
                    proc.kill()
                except Exception:
                    pass

    signal.signal(signal.SIGINT, lambda *_: sys.exit(0))
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))

    try:
        while True:
            if backend.poll() is not None:
                print(f"\n[BACKEND] exited with code {backend.returncode}", flush=True)
                break
            if frontend.poll() is not None:
                print(f"\n[FRONTEND] exited with code {frontend.returncode}", flush=True)
                break
            t1.join(timeout=0.3)
    except (KeyboardInterrupt, SystemExit):
        pass
    finally:
        shutdown()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
