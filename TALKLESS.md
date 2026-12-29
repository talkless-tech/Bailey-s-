# talkless-baileys

TALKLESS TECH WhatsApp library — Baileys-based (MIT), Node 20+.

- Install: `npm install git+https://github.com/talkless-tech/Bailey-s-.git`
- Pair a bot: https://pair.talkless.co.ke · Deploy: https://hub.talkless.co.ke
- Website: https://talkless.co.ke

Clean-library promise: no hidden requests, no covert auto-follow, no
hard-coded actions on your account. Channel follows and group joins only
happen when your own code calls `followChannel` / `joinGroupByInvite`.

See README.md for helpers, the proven status view/react shape, and
anti-replay guidance. Version 1.2.0 — all message types + prompts: buttons, list, single-select, interactive, live location, event, album, sticker pack, poll updates, channel send, incoming normalization (`normalizeIncomingMessage`, `parsePromptResponse`).
