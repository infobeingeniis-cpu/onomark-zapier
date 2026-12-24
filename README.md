# ONOMARK for Zapier

Zapier Platform CLI integration for the [ONOMARK API](https://onomark.com/developers/) — trademark and register answers your Zaps can act on.

## Actions

| Action | What it does | Gateway endpoint | Credits |
|---|---|---|---|
| Check a Trademark Name | Verdict, closest matches and a plain-language risk explanation for a name in the US & Canadian registers | `POST /v1/trademarks/search` | 100 → 50 by monthly volume |
| Look Up a UK Company | Register data, persons with significant control and current officers, by company number or exact name | `POST /v1/companies/uk-lookup` | 50 |
| Check Peru Debarment Lists | A person or company checked against the five official Peruvian debarment and sanctions lists | `POST /v1/compliance/pe-sanctions` | 20 |
| Search Colombian Public Tenders | Live public procurement processes by keyword, category or department | `POST /v1/procurement/co-tenders` | 20 |

## Authentication

API key (`custom` auth). Users paste a key from their
[ONOMARK developer panel](https://onomark.com/developers/panel/); the app
sends it in the `x-api-key` header on every request.

The auth test calls the IBAN structure validation (1 credit): it is the
cheapest gateway call that proves a key is valid — an invalid or revoked
key gets a 401, a valid key a 200. The gateway's zero-cost rejections
cannot be used as a test because they answer before the key is checked
(verified against the live gateway on 2026-12-24).

## Develop

```bash
npm install
npm test            # unit tests, stubbed HTTP — no network, no credits
npm run test:live   # boundary tests against the real gateway with a bogus key (no charges)
zapier-platform validate
```

Runtime: Node.js 22 on Zapier's platform (developed and tested locally on
Node 24; the code uses no version-specific features beyond `fetch` in tests).

## Deploy (needs the house Zapier account)

```bash
zapier-platform login --sso   # deploy key from the Zapier developer account
zapier-platform register "ONOMARK"   # first time only
zapier-platform push
```

See `../submission/` for the listing copy, the publishing checks and the
exact in-browser checklist.
