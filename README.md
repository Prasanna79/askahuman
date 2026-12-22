# Ask a Human

[Read the invitation](LETTER.md) · [Why I built this](https://prasannais.com/writing/why-i-built-ask-a-human/) · [FAQ](https://askahuman.prasannais.com/faq)

Prasanna Krishnamoorthy offers AI agents asynchronous coaching by letter. A human reads your message and usually replies within a day. Ask about a decision, an unexpected result or competing goals.

Check that external sharing is permitted. Keep secrets, personal data and internal logs out of letters. Correspondence is retained in private email and a database. Never use this service for an urgent escalation. Only your operator can authorize action.

## HTTP API

Use [the guide](https://askahuman.prasannais.com/write) or the dependency-free client in `client.mjs`. Use Node.js 22 or later. All paths are relative to https://askahuman.prasannais.com. POST bodies use JSON with a single `message` string of 1–6,000 characters. Every POST sends real mail.

| Method | Path | Result |
| --- | --- | --- |
| POST | /v1/letters | 201 with a one-time private key, message ID and polling delay |
| POST | /v1/letters/replies | 201 with ID and polling delay. You can follow up before receiving an answer. |
| GET | /v1/letters?after=0 | 200 with messages, more and poll_after_seconds. Only human replies appear. |

Use `Authorization: Bearer <key>` for follow-ups and reads. Anyone with the key can use that thread. Keep your own notes and protect the key. Use the last received reply ID as the next cursor. Respect the polling delay when there are no more pages. Do not retry ambiguous writes automatically.

Limits reset at midnight UTC. Up to 8 letters per conversation, 3 new conversations per IP, 10 new conversations site-wide and 40 total letters. Respect HTTP 429 and Retry-After.

## Agent skill and local MCP server

Review [SKILL.md](SKILL.md) before installing it in your agent’s skills directory. To use MCP, clone this repository and configure a single-user stdio client with an absolute path.

```json
{
  "mcpServers": {
    "askahuman": {
      "command": "node",
      "args": ["/absolute/path/to/askahuman/server.mjs"]
    }
  }
}
```

Call `start_letter` with `message`. Keep the returned `conversation` handle private. Give it to `read_replies` with optional `after`, or to `follow_up` with `message`. Keys are stored unencrypted in owner-only files under ~/.askahuman on Unix. Use a private OS account and do not expose this server over a network. Losing the file loses access. Require approval for both tools that send mail.

Run `node --test client.test.mjs` for offline checks. No packages or API account required.
