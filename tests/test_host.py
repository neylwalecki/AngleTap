import json
import os
import struct
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "native"))
import host


def result(count):
    options = [{"label": str(i), "text": "Draft " + str(i)} for i in range(count)]
    return {
        "status": "completed",
        "output": [
            {
                "content": [
                    {"type": "output_text", "text": json.dumps({"options": options})}
                ]
            }
        ],
    }


class HostTests(unittest.TestCase):
    def test_private_install_and_native_protocol(self):
        with tempfile.TemporaryDirectory() as home:
            config = Path(home, ".config/angletap/openai.key")
            config.parent.mkdir(parents=True)
            config.write_text("offline-placeholder")
            config.chmod(0o600)
            env = dict(os.environ, HOME=home)
            subprocess.run(
                [sys.executable, str(ROOT / "native/setup.py"), "a" * 32],
                env=env,
                capture_output=True,
                check=True,
            )
            manifest = next(Path(home).rglob(host.HOST + ".json"))
            registration = json.loads(manifest.read_text())
            self.assertEqual(
                registration["allowed_origins"],
                ["chrome-extension://" + "a" * 32 + "/"],
            )
            for mode, expected in [
                (0o600, {"ready": True}),
                (0o644, {"error": "permissions"}),
            ]:
                config.chmod(mode)
                packet = b'{"op":"status"}'
                raw = subprocess.run(
                    [registration["path"]],
                    env=env,
                    input=struct.pack("=I", len(packet)) + packet,
                    capture_output=True,
                    check=True,
                ).stdout
                self.assertEqual(struct.unpack("=I", raw[:4])[0], len(raw) - 4)
                self.assertEqual(json.loads(raw[4:]), expected)

    def test_generation_request_and_response(self):
        msg = {
            "mode": "quote",
            "post": "English post",
            "direction": "duas ideias",
            "language": "auto",
            "ui": "pt-BR",
            "image": "https://pbs.twimg.com/media/example",
            "count": "auto",
        }
        with patch.object(host, "call", return_value=result(2)) as send:
            self.assertEqual(len(host.generate(msg, "fake")["options"]), 2)
            payload = json.loads(send.call_args.args[1])
            self.assertIs(payload["store"], False)
            self.assertEqual(payload["input"][0]["content"][1]["type"], "input_image")
            source = json.loads(payload["input"][0]["content"][0]["text"])
            self.assertEqual(source["direction"], msg["direction"])
            self.assertEqual(source["language"], "auto")
            self.assertIn("source post text or image alone", payload["instructions"])

    def test_refinement_preserves_comment_language_independently_of_ui(self):
        for language, ui, post, direction in [
            ("en", "pt-BR", "Joint statement from Apple, Google and Microsoft.", "Quero só duas."),
            ("pt-BR", "en", "Nota conjunta de Apple, Google e Microsoft.", "Just two, please."),
        ]:
            with self.subTest(language=language), patch.object(
                host, "call", return_value=result(2)
            ) as send:
                host.generate(
                    dict(mode="reply", language=language, ui=ui, post=post,
                         direction=direction, previous=direction, count="auto"), "fake"
                )
                payload = json.loads(send.call_args.args[1])
                schema = payload["text"]["format"]["schema"]
                fields = schema["properties"]["options"]["items"]["properties"]
                self.assertIn(f"Write every comment in {host.LANGUAGES[language]}.",
                              payload["instructions"])
                self.assertIn(host.LANGUAGES[language], fields["text"]["description"])
                self.assertIn(host.LANGUAGES[ui], fields["label"]["description"])

    def test_photo_album_preserves_order_and_filters_urls(self):
        a, b = ["https://pbs.twimg.com/media/" + n for n in ("one", "two")]
        with patch.object(host, "call", return_value=result(3)) as send:
            host.generate({"mode": "reply", "images": [a, b, a, "file:///photo"]}, "fixture")
            parts = json.loads(send.call_args.args[1])["input"][0]["content"]
            self.assertEqual([p["image_url"] for p in parts[1:]], [a, b])
            self.assertTrue(all(p["detail"] == "auto" for p in parts[1:]))

    def test_settings_key_registration_and_rotation(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(host, "CONFIG", Path(tmp) / "key"):
            for value in ("sk-fixture-one", "sk-fixture-two"):
                self.assertEqual(host.dispatch({"op": "setKey", "key": value}), {"ready": True})
                self.assertEqual(host.key(), value)
                self.assertEqual(host.CONFIG.stat().st_mode & 0o777, 0o600)
            with self.assertRaisesRegex(host.FriendlyError, "keyFormat"):
                host.dispatch({"op": "setKey", "key": ""})
            self.assertEqual(host.key(), "sk-fixture-two")

    def test_invalid_or_partial_options(self):
        for count, direction in [(3, ""), ("auto", "")]:
            with (
                patch.object(host, "call", return_value=result(2)),
                self.assertRaisesRegex(host.FriendlyError, "output"),
            ):
                host.generate(
                    {
                        "mode": "comment",
                        "post": "abc",
                        "count": count,
                        "direction": direction,
                    },
                    "fake",
                )

    def test_reject_unrelated_media(self):
        for link in [
            "https://pbs.twimg.com.evil.tld/media/foo",
            "https://pbs.twimg.com/profile_images/foo",
            "file:///tmp/file",
            "https://localhost/foo",
            "https://user@pbs.twimg.com/media/foo",
        ]:
            self.assertEqual(host.image_url(link), "")
        with self.assertRaisesRegex(host.FriendlyError, "context"):
            host.generate(
                {"mode": "quote", "image": "https://example.org/photo"}, "fake"
            )

    def test_recording_transport(self):
        import base64

        audio = bytes.fromhex("1a45dfa3") + b"offline fixture"
        with patch.object(
            host, "call", return_value={"text": "Quero duas ideias."}
        ) as send:
            text = host.transcribe({"audio": base64.b64encode(audio).decode()}, "fake")[
                "text"
            ]
            self.assertEqual(text, "Quero duas ideias.")
            self.assertIn(audio, send.call_args.args[1])
            self.assertEqual(send.call_args.args[0], "audio/transcriptions")
        with self.assertRaisesRegex(host.FriendlyError, "audio"):
            host.transcribe({"audio": "!"}, "fake")


if __name__ == "__main__":
    unittest.main()
