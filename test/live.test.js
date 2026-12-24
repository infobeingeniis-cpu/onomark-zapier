'use strict';

// Live boundary tests against the real ONOMARK gateway, using a bogus
// key on purpose: they verify the integration fails cleanly and with
// friendly messages at the authentication boundary. They spend no
// credits (every call is rejected before any charge).
// Run with: npm run test:live   (needs network)

const { test } = require('node:test');
const assert = require('node:assert');

const errors = require('../node_modules/zapier-platform-core/src/errors');
const App = require('../index');
const authentication = require('../authentication');

const BOGUS = { api_key: 'onmk_invalid_test_key_000' };

// A z.request backed by fetch that mimics the platform: it first runs
// the app's beforeRequest hooks (which add the x-api-key header), then
// performs the real HTTP call.
const makeLiveZ = () => ({
  errors,
  request: async (opts) => {
    let req = { method: opts.method, headers: { ...(opts.headers || {}) }, body: opts.body };
    for (const hook of App.beforeRequest) {
      req = hook(req, {}, { authData: BOGUS });
    }
    const res = await fetch(opts.url, {
      method: req.method,
      headers: req.headers,
      body: req.body ? JSON.stringify(req.body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) { /* keep null */ }
    return { status: res.status, json, content: text, headers: {} };
  },
});

test('live: auth test rejects a bogus key with a friendly message', async () => {
  const z = makeLiveZ();
  await assert.rejects(
    () => authentication.test(z, { authData: BOGUS }),
    /does not appear to be valid/
  );
});

test('live: trademark check rejects a bogus key before any charge', async () => {
  const z = makeLiveZ();
  await assert.rejects(
    () => App.creates.trademark_check.operation.perform(z, { inputData: { name: 'nike' }, authData: BOGUS }),
    /does not appear to be valid/
  );
});

test('live: uk lookup input validation happens locally', async () => {
  const z = makeLiveZ();
  await assert.rejects(
    () => App.creates.uk_company_lookup.operation.perform(z, { inputData: {}, authData: BOGUS }),
    /company number or an exact company name/
  );
});
