'use strict';

// Unit tests with a stubbed z.request (no network, no credits).
// Run with: npm test

const { test } = require('node:test');
const assert = require('node:assert');

// The same error classes the platform puts on z.errors at runtime.
const errors = require('../node_modules/zapier-platform-core/src/errors');

const App = require('../index');
const authentication = require('../authentication');

const BOGUS = { api_key: 'onmk_invalid_test_key_000' };

// Builds a z stub whose request() records the call and replies with the
// canned { status, json } the test configures.
const makeZ = (canned) => {
  const calls = [];
  const z = {
    errors,
    request: async (opts) => {
      calls.push(opts);
      return {
        status: canned.status,
        json: canned.json,
        content: JSON.stringify(canned.json),
        headers: {},
      };
    },
  };
  return { z, calls };
};

const bundle = (inputData, authData = BOGUS) => ({ inputData, authData });

test('beforeRequest adds the x-api-key header from authData', () => {
  const hook = App.beforeRequest[0];
  const withKey = hook({ headers: {} }, {}, { authData: BOGUS });
  assert.equal(withKey.headers['x-api-key'], BOGUS.api_key);
  const without = hook({ headers: {} }, {}, { authData: {} });
  assert.equal(without.headers['x-api-key'], undefined);
});

test('trademark_check posts the right body and flattens the envelope', async () => {
  const envelope = {
    data: {
      query: 'lumara',
      countries: ['US', 'CA'],
      verdict: 'conflict',
      matches: [
        { country: 'US', denominacion: 'LUMARA', titular: 'Example LLC', clases: [9], estado_registro: 'Registered', similitud: 1.0 },
      ],
      explanation: 'An identical live trademark was found.',
      total_matches: 1,
      truncated: false,
    },
    credits_charged: 100,
    balance_after: 900,
    latency_ms: 1200,
  };
  const { z, calls } = makeZ({ status: 200, json: envelope });
  const out = await App.creates.trademark_check.operation.perform(
    z,
    bundle({ name: 'lumara' })
  );
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.endsWith('/v1/trademarks/search'));
  assert.equal(calls[0].method, 'POST');
  assert.deepEqual(calls[0].body, { name: 'lumara', countries: ['US', 'CA'] });
  assert.equal(out.verdict, 'conflict');
  assert.equal(out.matches[0].denominacion, 'LUMARA');
  assert.equal(out.credits_charged, 100);
  assert.equal(out.balance_after, 900);
});

test('trademark_check accepts a single market as a string', async () => {
  const { z, calls } = makeZ({ status: 200, json: { data: {}, credits_charged: 100, balance_after: 1, latency_ms: 1 } });
  await App.creates.trademark_check.operation.perform(z, bundle({ name: 'nike', countries: 'US', limit: 5 }));
  assert.deepEqual(calls[0].body, { name: 'nike', countries: ['US'], limit: 5 });
});

test('uk_company_lookup requires a number or a name, without calling the API', async () => {
  const { z, calls } = makeZ({ status: 200, json: {} });
  await assert.rejects(
    () => App.creates.uk_company_lookup.operation.perform(z, bundle({})),
    /company number or an exact company name/
  );
  assert.equal(calls.length, 0);
});

test('uk_company_lookup maps the company into flat fields', async () => {
  const envelope = {
    data: {
      query: { company_number: '01611684', name: null },
      found: true,
      company: {
        company_number: '01611684',
        name: 'TESCO (OVERSEAS) LIMITED',
        status: 'Liquidation',
        company_type: 'Private limited company',
        registered_office_address: '1 MORE LONDON PLACE, LONDON, SE1 2AF',
        officers: [{ name: 'TESCO SECRETARIES LIMITED', role: 'corporate-secretary', appointed_on: '2013-10-15' }],
      },
      other_exact_matches: [],
      close_matches: [],
    },
    credits_charged: 50,
    balance_after: 950,
    latency_ms: 2400,
  };
  const { z, calls } = makeZ({ status: 200, json: envelope });
  const out = await App.creates.uk_company_lookup.operation.perform(z, bundle({ company_number: '01611684' }));
  assert.deepEqual(calls[0].body, { company_number: '01611684' });
  assert.equal(out.found, true);
  assert.equal(out.company_name, 'TESCO (OVERSEAS) LIMITED');
  assert.equal(out.officers[0].name, 'TESCO SECRETARIES LIMITED');
  assert.equal(out.credits_charged, 50);
});

test('pe_sanctions_check sends only the fields provided', async () => {
  const envelope = { data: { verdict: 'no_match', matches: [], possible_matches: [], lists_checked: [] }, credits_charged: 20, balance_after: 10, latency_ms: 900 };
  const { z, calls } = makeZ({ status: 200, json: envelope });
  const out = await App.creates.pe_sanctions_check.operation.perform(z, bundle({ document: '20100994128' }));
  assert.deepEqual(calls[0].body, { document: '20100994128' });
  assert.equal(out.verdict, 'no_match');
});

test('pe_sanctions_check requires a document or a name', async () => {
  const { z, calls } = makeZ({ status: 200, json: {} });
  await assert.rejects(
    () => App.creates.pe_sanctions_check.operation.perform(z, bundle({})),
    /document number \(RUC or DNI\) or a name/
  );
  assert.equal(calls.length, 0);
});

test('co_tenders_search requires at least one filter', async () => {
  const { z, calls } = makeZ({ status: 200, json: {} });
  await assert.rejects(
    () => App.creates.co_tenders_search.operation.perform(z, bundle({})),
    /at least one filter/
  );
  assert.equal(calls.length, 0);
});

test('co_tenders_search posts filters and returns data_as_of', async () => {
  const envelope = {
    data: { query: { q: null, category: 'salud', region: null }, results: [{ id: 'CO1.REQ.1', entity: 'UNIVERSIDAD DE ANTIOQUIA' }], count: 1, data_as_of: '2026-12-20T22:09:58.480Z', freshness_note: 'lag note' },
    credits_charged: 20,
    balance_after: 930,
    latency_ms: 640,
  };
  const { z, calls } = makeZ({ status: 200, json: envelope });
  const out = await App.creates.co_tenders_search.operation.perform(z, bundle({ category: 'salud', limit: 5 }));
  assert.deepEqual(calls[0].body, { category: 'salud', limit: 5 });
  assert.equal(out.count, 1);
  assert.equal(out.data_as_of, '2026-12-20T22:09:58.480Z');
});

test('a 402 answer becomes a HaltedError about credits', async () => {
  const { z } = makeZ({ status: 402, json: { error: 'insufficient_credits' } });
  await assert.rejects(
    () => App.creates.trademark_check.operation.perform(z, bundle({ name: 'nike' })),
    (err) => err.name === 'HaltedError' && /enough credits/.test(err.message)
  );
});

test('a 401 answer becomes a friendly invalid-key error', async () => {
  const { z } = makeZ({ status: 401, json: { error: 'invalid_key' } });
  await assert.rejects(
    () => App.creates.trademark_check.operation.perform(z, bundle({ name: 'nike' })),
    /does not appear to be valid/
  );
});

test('a 502 answer explains the full refund', async () => {
  const { z } = makeZ({ status: 502, json: { error: 'source_unavailable' } });
  await assert.rejects(
    () => App.creates.co_tenders_search.operation.perform(z, bundle({ category: 'salud' })),
    /fully refunded/
  );
});

test('auth test returns the answer for a valid key', async () => {
  const { z, calls } = makeZ({ status: 200, json: { data: { valid: true }, credits_charged: 1, balance_after: 24, latency_ms: 40 } });
  const out = await authentication.test(z, { authData: BOGUS });
  assert.equal(out.data.valid, true);
  assert.ok(calls[0].url.endsWith('/v1/validate/iban'));
});

test('auth test throws a friendly error for an invalid key', async () => {
  const { z } = makeZ({ status: 401, json: { error: 'invalid_key' } });
  await assert.rejects(() => authentication.test(z, { authData: BOGUS }), /does not appear to be valid/);
});
