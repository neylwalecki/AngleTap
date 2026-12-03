#!/usr/bin/env python3
"""Register AngleTap for this OS user. Never prints or receives a key as an argument."""

import argparse
import getpass
import json
import os
import re
import shlex
import sys
import tempfile
from pathlib import Path

from host import CONFIG, HOST


def write_private(path, contents, mode=0o600):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as output:
        try:
            output.write(contents)
            output.flush()
            os.fchmod(output.fileno(), mode)
            os.replace(output.name, path)
        finally:
            Path(output.name).unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("extension_id", help="ID from chrome://extensions")
    parser.add_argument("--change-key", action="store_true")
    args = parser.parse_args()
    if not re.fullmatch("[a-p]{32}", args.extension_id):
        parser.error("Expected a 32-letter Chrome extension ID (a-p).")
    dirs = {
        "darwin": "Library/Application Support/Google/Chrome/NativeMessagingHosts",
        "linux": ".config/google-chrome/NativeMessagingHosts",
    }
    if sys.platform not in dirs:
        parser.error("This installer supports Google Chrome on macOS and Linux.")
    if args.change_key or not CONFIG.exists():
        secret = getpass.getpass("OpenAI project API key (hidden): ").strip()
        if not secret:
            parser.error("A key is required.")
        write_private(CONFIG, secret)
    launcher = CONFIG.parent / "launch"
    host_file = Path(__file__).resolve().with_name("host.py")
    write_private(
        launcher,
        "#!/bin/sh\nexec " + shlex.join([sys.executable, str(host_file)]) + "\n",
        0o700,
    )
    registration = {
        "name": HOST,
        "description": "AngleTap local AI helper",
        "path": str(launcher),
        "type": "stdio",
        "allowed_origins": ["chrome-extension://" + args.extension_id + "/"],
    }
    write_private(
        Path.home() / dirs[sys.platform] / (HOST + ".json"), json.dumps(registration)
    )
    print("AngleTap registered. Open its settings in Chrome and check the connection.")


if __name__ == "__main__":
    main()
