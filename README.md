# AngleTap

Find something worth saying on X or LinkedIn. Open **AngleTap** beside a reply, quote or comment to see three different ideas. Pick one, edit it, or guide a new round by typing or dictating. Bring your own OpenAI API account.

## Experimentar antes de configurar

Abra [a demonstração offline](tests/demo.html) no Chrome. Experimente o mesmo painel em uma citação, uma resposta e um comentário. A demonstração usa exemplos fixos. A extensão instalada usa o conteúdo do post e a sua chave. Consulte a [especificação em português](docs/SPEC.md) para ver os critérios de produto.

## Install locally

Use desktop Chrome 116 or later. Installation requires only the browser.

1. Keep the project in a stable folder. In `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the **extension** directory.
2. Open AngleTap's **Settings**, paste your [OpenAI project API key](https://platform.openai.com/api-keys) and click **Save key**. The first API request checks access and billing.
3. Review what is sent, enable requests and save your preferences. Refresh any already-open X or LinkedIn tab, open its reply or comment editor, then click **AngleTap**.

Upgrading from the Python helper? Reload the extension in place and enter your key in Settings once. Existing writing preferences stay in the same Chrome profile. The extension does not import or delete the old key file.

The UI follows the browser language (Brazilian Portuguese or English). On macOS, grant Chrome microphone access when using dictation. If Chrome does not assign the suggested Option/Alt + Shift + A shortcut, choose one in `chrome://extensions/shortcuts`.

## Using it

- **First round.** Open AngleTap for the post you are acting on. Three short suggestions appear, with angle labels in your interface language. In Auto, the model uses the language of the source post. You can explicitly select English or Brazilian Portuguese.
- **Research a reference.** Type or dictate “search for…” in your direction. Web search defaults to **Only when I ask**. Settings also offers **When helpful** and **Never**. A lookup uses your OpenAI account and may cost extra. Links below each idea open its sources. Refining the same post in the same editor reuses the research, so “make it shorter” only generates new wording.
- **Check the source.** Expand the source preview to correct incomplete text, or deselect a photo or nearby comments for that request. Photos and comments first need to be enabled in preferences. If Chrome exposes insufficient context, focus the editor and use the shortcut to supply the source manually.
- **Refine.** Type a direction in either language. For example, “quero duas sobre quem assinou”. Leave the number on Auto to follow that direction, or choose 1, 2 or 3. Generate another set. Your existing editor text stays in place until you pick a suggestion.
- **Dictate.** Choose **Dictate** in the post panel, speak, and press **Finish** to transcribe. The recording ends automatically at 45 seconds. Review the transcript in the direction box, then request the next set. Cancel before sending to discard the take. On first use, Chrome can ask for microphone access beside the post. Grant access to AngleTap to continue, or cancel with × in the direction field.
- **Insert or undo.** Click a suggestion to insert it at the cursor in your draft. Select a passage first to replace just that passage. Click another suggestion to combine ideas. **Undo last insertion** removes the most recent addition and restores any text it replaced. For editors containing embedded mentions or media, it offers text to copy. You publish with the platform's normal button.
- **AngleTap instructions.** Expand this section below **Your voice** in Settings to view or edit the editorial prompt. Save to apply it to the next request, including in an open editor. Choose **Restore default** and save to follow the built-in instructions again.
- **Voice.** Save a short style preference and a few examples you choose. They apply to future requests and are editable in Settings.

## Data and API usage

The extension only runs on `x.com` and `www.linkedin.com`. Its background service worker contacts api.openai.com directly. It uses the OpenAI Responses API for ideas (`gpt-4.1-mini`, `store: false`) and the transcription endpoint for dictation (`gpt-4o-mini-transcribe`). API usage is billed by OpenAI. The software has no hosted AngleTap backend.

A generation sends the source text, existing draft, direction, voice preferences, requested language, and earlier options from the same editor. If enabled, it can include up to three visible conversation excerpts and public photo URLs from the target post. Choose no photos, the first supported photo, or all supported photos currently loaded on the page. Each photo adds billable input. The panel shows the photo count and indicates when a video is excluded. Private images, videos and linked articles are outside the initial media support. The provider must be able to fetch the photo. When an image request fails, expand the source, deselect the photo and retry. Dictation sends the audio to OpenAI when you choose to finish and transcribe (or send a recording stopped at the time limit). [OpenAI API data controls](https://platform.openai.com/docs/guides/your-data)

Preferences are stored in this Chrome profile. Draft sets live in memory while their editor exists. The API key stays in extension-origin IndexedDB in this Chrome profile. It is sent to OpenAI to authenticate requests. Content scripts on X and LinkedIn receive only results or error codes. The key does not sync between devices. A masked field indicates a saved key. Choose **Change key** to replace it. Someone with access to your browser profile may be able to recover the key. [OpenAI key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)

Removing the extension clears its profile storage. You can also revoke the key in your OpenAI account. Users of the old helper can separately remove its per-user NativeMessagingHosts registration for `org.angletap.assistant` and its files in `~/.config/angletap` when they are finished with that installation.

## Verification

Run `node --test tests/*.test.cjs` for the API contract, message routing and microphone controls, and `node tests/browser_check.cjs` for the offline Chrome journeys. Set `ANGLETAP_CHROME` to a Chrome or Chromium executable when necessary. Tests use temporary profiles, synthetic input and mocked provider responses.

Site markup can vary by account or change over time. Review the source preview, particularly for truncated posts. Real-session compatibility, editorial quality, API billing access and physical microphone permissions require a live acceptance check. This repository is a local pre-release for an intended open-source project. License selection is pending before public release.
