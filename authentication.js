'use strict';

const { BASE_URL, PANEL_URL, friendlyHttpError } = require('./lib/gateway');

// API-key authentication ("custom" auth in Zapier Platform terms).
// The key travels in the `x-api-key` header, added by the beforeRequest
// hook in index.js, so no action ever asks for credentials itself.
//
// Auth test: Zapier requires a live test request. The gateway has no free
// "who am I" endpoint, and its pre-charge rejections (for example the
// logo-check market check) answer 400 for invalid keys too, so they cannot
// prove a key is valid. The cheapest call that does prove it is an IBAN
// structure validation (1 credit, answered locally by the gateway in well
// under a second): a valid key returns 200, an invalid or revoked key
// returns 401/403. Each connection test therefore costs 1 credit
// (about EUR 0.01 at pack prices).
const test = async (z, bundle) => {
  const response = await z.request({
    url: `${BASE_URL}/v1/validate/iban`,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: { iban: 'DE89 3704 0044 0532 0130 00' },
    skipThrowForStatus: true,
  });
  if (response.status >= 200 && response.status < 300) {
    return response.json;
  }
  throw friendlyHttpError(z, response.status, response.json || {});
};

module.exports = {
  type: 'custom',
  fields: [
    {
      key: 'api_key',
      label: 'API key',
      required: true,
      type: 'password',
      helpText:
        'Find or create your key in the ' +
        `[ONOMARK developer panel](${PANEL_URL}). ` +
        'New accounts include 25 free trial credits — no card required.',
    },
  ],
  test,
  connectionLabel: 'ONOMARK account',
};
