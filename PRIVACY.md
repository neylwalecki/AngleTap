# AngleTap privacy policy

[Português (Brasil)](PRIVACY.pt-BR.md) · [Español](PRIVACY.es.md)

AngleTap helps you draft replies, quotes and comments on X and LinkedIn. You choose whether to enable requests to OpenAI in Settings. OpenAI is the API provider you connect with your own key. AngleTap has no account service, analytics or developer-operated backend.

## What happens when you use AngleTap

| Action | Data and purpose |
| --- | --- |
| Open an editor on a supported site | The extension identifies the editor and associated post within the page to place its button. |
| Open the suggestion panel or request another round | To generate ideas, the extension sends OpenAI the source post, available author identifier, your current draft, direction, writing preferences and instructions, language choices and earlier suggestions in this editor. |
| Enable photos or visible replies | Compatible public photo URLs or up to three nearby reply excerpts can accompany the request. The panel shows how many photos will be included. You can deselect these inputs before a new round. The extension does not send video. |
| Request web research | OpenAI can search using the post, available author identifier, direction and enabled photos. Research may involve OpenAI's search providers. The cited findings can accompany later generations for the same post in the same editor. The default is to search only when you ask. |
| Dictate a direction | Chrome requests microphone access when needed. Audio is captured temporarily. Choosing to finish and transcribe sends it to OpenAI. You can cancel before submitting, or review and edit the returned text. |
| Select an idea | The extension inserts its text in the site's draft. Publishing is a separate action you control on the site. |

## Storage and control

Your API key is stored in IndexedDB for the extension in this Chrome profile. It is sent over HTTPS to OpenAI to authenticate requests. The masked field indicates that a key is configured. Someone with access to the browser profile may be able to recover the key. Preferences and writing examples are stored locally. Research and suggestions are kept in memory while the editor exists. The host website handles its own drafts.

You can replace the key, change or clear writing examples, restrict optional inputs, or disable API requests in Settings. Removing AngleTap clears its local extension storage. You can revoke the key in your OpenAI account. OpenAI handles submitted data under the terms and data controls for your API account. AngleTap requests `store: false` for Responses API calls. This setting does not determine all provider retention. [OpenAI API data controls](https://platform.openai.com/docs/guides/your-data)

AngleTap uses this data only to provide the features described here. The developer does not sell user data, use it for advertising or use it for credit decisions. To ask about this policy, contact the maintainer through the project's GitHub repository. Keep API keys, recordings and private drafts out of public issues.
