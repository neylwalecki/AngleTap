# Chrome Web Store submission

## Package and listing

Package the contents of the extension directory with `manifest.json` at the ZIP root. Include the MIT license. The extension's name is AngleTap. Its short descriptions come from the manifest and message catalogs. Use the [localized descriptions](listing.md) and the matching [English](../images/reply-en.png), [Portuguese](../images/reply-pt-BR.png) and [Spanish](../images/reply-es.png) screenshots. Each screenshot shows the actual panel with an example conversation. The [128 px store icon](../../extension/brand/icon-128.png) is included.

## Privacy disclosures for the dashboard

**Single purpose.** Help the user draft and refine a reply, quote or comment in the current X or LinkedIn post editor.

| Access | Justification |
| --- | --- |
| Storage | Save language, writing instructions, consent and media preferences in this Chrome profile. |
| Offscreen | Record microphone audio while the reader dictates in the editor. |
| Side panel | Show Chrome's microphone permission flow when the user initiates dictation. |
| X and LinkedIn content scripts | Identify the supported post and editor, show suggestions and insert selected text into the draft. |
| api.openai.com | Authenticate with the user's key and request suggestions, optional web research and audio transcription. |

All executable code is packaged with the extension. The API returns data for display. Disclose authentication information (the OpenAI key), website content (post text, author, public photo URLs and optional replies), and personal communications (drafts, voice examples, directions and submitted audio). Author handles can identify individuals. Reflect those identifiers in the dashboard's personally identifiable information disclosure. The developer does not sell user data or use it for advertising or credit decisions.

## Review steps

1. Set the Chrome UI language to a supported language. Open the extension's Settings and confirm the localized labels and the three output-language options.
2. To try generation, use an OpenAI API key with billing enabled. Save it in Settings, enable requests and save preferences. Open an X post with a reply editor or a LinkedIn post with comments available.
3. Generate a round, dictate or type a direction, choose an idea and verify the draft before publishing. For research, try “search for…” and then “make it shorter” in the same editor.
4. Before submission, supply the public repository and support URLs, a public HTTPS URL for the [privacy policy](../../PRIVACY.md), the publisher account and its verified contact. Arrange any review-only credentials privately if the reviewer needs access. Never put a key in the package or listing.

[Chrome Web Store listing requirements](https://developer.chrome.com/docs/webstore/cws-dashboard-listing) · [Privacy tab](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)
