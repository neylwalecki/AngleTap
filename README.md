# AngleTap

English · [Português (Brasil)](README.pt-BR.md) · [Español](README.es.md)

Find something worth saying on X or LinkedIn. Open AngleTap beside a post to get ideas for a reply, quote or comment. Type or dictate a direction, choose a suggestion and edit it in the site's own composer.

![AngleTap showing two English replies to a post about filming with a desk lamp](docs/images/reply-en.png)

## Install in Chrome

1. Download the repository using **Code → Download ZIP** and extract it into a folder you plan to keep.
2. Open `chrome://extensions` in desktop Chrome 116 or later. Enable **Developer mode**, click **Load unpacked** and select the **extension** folder inside the extracted project.
3. Open AngleTap's **Settings**. Paste your own [OpenAI API key](https://platform.openai.com/api-keys), click **Save key**, review the data options, enable requests and save your preferences. OpenAI bills API usage to your account.
4. Refresh any open X or LinkedIn tab. Open a reply, quote or comment editor and click **AngleTap**. Click an idea to insert it at the cursor. A selected passage is replaced. **Undo last insertion** reverses that edit. You decide when to publish.

| Open AngleTap beside Reply | Choose an idea to insert it at the cursor |
| --- | --- |
| [![Open AngleTap beside Reply](docs/images/launcher-en.png)](docs/images/launcher-en.png) | [![Choose an idea to insert it at the cursor](docs/images/draft-en.png)](docs/images/draft-en.png) |

## Make it sound like you

- The interface supports English, Brazilian Portuguese and Spanish. In **Auto**, suggestions follow the post. For example, dictate in Spanish and receive English replies to an English post. You can also choose the output language yourself.
- Use **Dictate** to give a direction. Grant microphone access when Chrome asks, finish recording, review the transcription and generate another round. **Your voice** saves examples and preferences for future posts.
- Expand **Source** to check the post text, optional photos and visible replies. Video is excluded. Web search defaults to **Only when I ask**. Ask for a lookup, then say “make it shorter” in the same editor to reuse the sources. Source links stay beside the ideas.
- The toolbar icon opens Settings. Use **Alt/Option + Shift + A** to open AngleTap at the focused editor. You can change the binding at `chrome://extensions/shortcuts`.

## Privacy and development

The extension sends requests directly to OpenAI. Your API key stays in this Chrome profile and is sent to OpenAI for authentication. See [what gets sent and how to remove your data](PRIVACY.md). If upgrading from the former Python helper, enter your key once in Settings.

Run `node --test tests/*.test.cjs` and `node tests/browser_check.cjs` from the repository root. Browser tests require desktop Chrome or Chromium. Set `ANGLETAP_CHROME` to the executable if needed. Tests use temporary profiles and simulated API responses.

[Product specification](docs/SPEC.md) · [MIT license](LICENSE)
