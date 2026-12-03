"""Exercise the real editors in a fresh headless Chrome profile, entirely offline."""

import os
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHROME = (
    os.getenv("ANGLETAP_CHROME")
    or shutil.which("google-chrome")
    or shutil.which("chromium")
    or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
)
with tempfile.TemporaryDirectory() as tmp:
    target = Path(tmp)
    shutil.copytree(ROOT / "extension", target / "extension")
    (target / "tests").mkdir()
    shutil.copy(ROOT / "tests/demo.js", target / "tests/demo.js")
    html = (ROOT / "tests/demo.html").read_text()
    # Test-only observer for the closed shadow tree. The shipped page cannot inspect it.
    html = html.replace(
        '<script src="../extension/strings.js">',
        """<script>
    const shadows=[];const attach=Element.prototype.attachShadow;
    Element.prototype.attachShadow=function(init){const root=attach.call(this,init);shadows.push(root);return root;};
    </script><script src="../extension/strings.js">""",
    )
    script = (ROOT / "tests/journey.js").read_text()
    page = target / "tests/test.html"
    page.write_text(html.replace("</html>", "<script>" + script + "</script></html>"))
    run = subprocess.run(
        [
            CHROME,
            "--headless",
            "--disable-gpu",
            "--disable-extensions",
            "--no-first-run",
            "--disable-background-networking",
            "--no-default-browser-check",
            "--user-data-dir=" + str(target / "profile"),
            "--allow-file-access-from-files",
            "--virtual-time-budget=12000",
            "--dump-dom",
            page.as_uri(),
        ],
        check=False,
        capture_output=True,
        text=True,
        timeout=70,
    )
    marker = 'id="result"'
    if 'data-qa="PASS"' not in run.stdout:
        excerpt = (
            run.stdout.partition(marker)[2][:420]
            if marker in run.stdout
            else run.stderr[-1500:]
        )
        raise SystemExit("Chrome journey failed: " + excerpt)
    print(
        "PASS: X quote, X reply, LinkedIn comment, language, source, text and dictation refinement, restoration, late edit, request failure."
    )
