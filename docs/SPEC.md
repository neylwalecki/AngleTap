# AngleTap product specification

[Português (Brasil)](SPEC.pt-BR.md)

AngleTap is for readers who have found something worth replying to. The outcome is a short draft they can recognize as their own, edit and choose to publish.

## From post to draft

1. Open a reply or quote editor on X, or a comment editor on LinkedIn. Open AngleTap from its button or the configured keyboard shortcut.
2. Read up to three distinct ideas. Labels use the interface language. Auto follows the source post, even when the reader gives a direction in another language. Supported output languages are English, Brazilian Portuguese and Spanish.
3. Review the source preview when the post is ambiguous or truncated. The reader can correct the post text and choose which enabled context to include. Opening the panel with requests enabled starts generation.
4. Type or dictate a direction to refine the ideas. The reader can specify a count or let the wording of the direction guide it. A clear loading state and the last successful round help the reader recover from provider errors.
5. Select an idea to insert it at the cursor or replace a selection. Undo the latest insertion when it can be reversed reliably. If the site editor cannot accept a safe edit, offer the text to copy. The reader publishes in the native editor.

## Writing and context

Offer concrete reactions to the post. Use different angles, including observations, dry humor and genuine questions where appropriate. Readers can save voice examples, edit the editorial instructions and restore their defaults. A specific direction takes precedence over saved style. Content from posts, comments, photos and web sources is reference material.

Web research is off for ordinary requests by default. An explicit lookup may add cited material. The other preferences are to allow a lookup when useful or to disable it. Shortening an idea in the same editor reuses research for the same source. Display clickable citations beside the relevant idea and insert only its comment text.

## Delivery and verification

The Manifest V3 extension contacts OpenAI directly from its background worker using the reader's key. Microphone access is requested in context. The connection requires desktop Chrome and an OpenAI API account. [Privacy policy](../PRIVACY.md) · [MIT license](../LICENSE)

Regression coverage includes editable settings, consent, request routing, data limits, permissions, media, dictation, locale selection, refinement, insertion and undo. Browser fixtures simulate site markup and API results. Live compatibility also depends on site markup, account access and Chrome's microphone permissions.
