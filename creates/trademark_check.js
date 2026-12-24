'use strict';

const { post, unwrap } = require('../lib/gateway');

// POST /v1/trademarks/search — name check against the live US and
// Canadian registers. (The EU register is covered by the gateway's
// name + logo check, which needs an image upload and is not part of
// this Zapier action.)
const perform = async (z, bundle) => {
  const input = bundle.inputData || {};

  let countries = input.countries;
  if (typeof countries === 'string') {
    countries = countries.split(',').map((c) => c.trim()).filter(Boolean);
  }
  if (!Array.isArray(countries) || countries.length === 0) {
    countries = ['US', 'CA'];
  }

  const body = { name: input.name, countries };
  const limit = parseInt(input.limit, 10);
  if (!Number.isNaN(limit)) {
    body.limit = limit;
  }

  const envelope = await post(z, bundle, '/v1/trademarks/search', body);
  return unwrap(envelope);
};

module.exports = {
  key: 'trademark_check',
  noun: 'Trademark Check',
  display: {
    label: 'Check a Trademark Name',
    description:
      'Checks a name against the live US and Canadian trademark registers and returns a verdict, the closest matches and a plain-language explanation of the risk.',
  },
  operation: {
    inputFields: [
      {
        key: 'name',
        label: 'Name to check',
        required: true,
        type: 'string',
        helpText: 'The brand, product or company name you want to examine.',
      },
      {
        key: 'countries',
        label: 'Registers to search',
        required: false,
        type: 'string',
        list: true,
        choices: { US: 'United States', CA: 'Canada' },
        default: 'US,CA',
        helpText: 'Defaults to both registers.',
      },
      {
        key: 'limit',
        label: 'Maximum matches',
        required: false,
        type: 'integer',
        default: '10',
        helpText: 'How many closest matches to return, from 1 to 10.',
      },
    ],
    outputFields: [
      { key: 'verdict', label: 'Verdict', type: 'string' },
      { key: 'explanation', label: 'Risk explanation', type: 'string' },
      { key: 'total_matches', label: 'Total matches', type: 'integer' },
      { key: 'truncated', label: 'Results truncated', type: 'boolean' },
      { key: 'matches[]denominacion', label: 'Match — name' },
      { key: 'matches[]titular', label: 'Match — owner' },
      { key: 'matches[]country', label: 'Match — register' },
      { key: 'matches[]estado_registro', label: 'Match — status' },
      { key: 'matches[]similitud', label: 'Match — similarity', type: 'number' },
      { key: 'credits_charged', label: 'Credits charged', type: 'integer' },
      { key: 'balance_after', label: 'Credit balance after', type: 'integer' },
    ],
    sample: {
      query: 'lumara',
      countries: ['US', 'CA'],
      verdict: 'conflict',
      matches: [
        {
          country: 'US',
          denominacion: 'LUMARA',
          titular: 'Example LLC',
          clases: [9],
          estado_registro: 'Registered',
          similitud: 1.0,
        },
      ],
      explanation:
        'An identical live trademark was found. Using this name carries a direct conflict risk.',
      total_matches: 1,
      truncated: false,
      credits_charged: 100,
      balance_after: 900,
      latency_ms: 1200,
    },
    perform,
  },
};
