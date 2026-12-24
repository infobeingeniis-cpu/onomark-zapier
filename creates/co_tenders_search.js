'use strict';

const { post, unwrap } = require('../lib/gateway');

// POST /v1/procurement/co-tenders — search of live Colombian public
// procurement processes. Category values are the gateway's own
// plain-language group names (Spanish tokens), shown with an English
// gloss in the dropdown.
const CATEGORIES = {
  obras: 'Construction (obras)',
  salud: 'Health (salud)',
  'tecnología': 'Technology (tecnología)',
  profesionales: 'Professional services (profesionales)',
  'educación': 'Education (educación)',
  alimentos: 'Food (alimentos)',
  transporte: 'Transport (transporte)',
  seguridad: 'Security (seguridad)',
  sociales: 'Social services (sociales)',
  oficina: 'Office supplies (oficina)',
  muebles: 'Furniture (muebles)',
  limpieza: 'Cleaning (limpieza)',
  ambiente: 'Environment (ambiente)',
  'energía': 'Energy (energía)',
  equipos: 'Equipment (equipos)',
  turismo: 'Tourism (turismo)',
  publicidad: 'Advertising (publicidad)',
  otros: 'Other (otros)',
};

const perform = async (z, bundle) => {
  const input = bundle.inputData || {};
  const body = {};
  if ((input.q || '').trim()) body.q = input.q.trim();
  if (input.category) body.category = input.category;
  if ((input.region || '').trim()) body.region = input.region.trim();
  const limit = parseInt(input.limit, 10);
  if (!Number.isNaN(limit)) body.limit = limit;

  if (!body.q && !body.category && !body.region) {
    throw new z.errors.Error(
      'Add at least one filter — a keyword, a category or a department — so ONOMARK knows which Colombian tenders to search for.',
      'MissingInput',
      400
    );
  }

  const envelope = await post(z, bundle, '/v1/procurement/co-tenders', body);
  return unwrap(envelope);
};

module.exports = {
  key: 'co_tenders_search',
  noun: 'Colombian Tender Search',
  display: {
    label: 'Search Colombian Public Tenders',
    description:
      'Searches live Colombian public procurement processes by keyword, category or department and returns the most recent matches, with the date the data is current to.',
  },
  operation: {
    inputFields: [
      {
        key: 'q',
        label: 'Keyword',
        required: false,
        type: 'string',
        helpText: 'Matched against each process title, description and contracting entity. Fill in at least one of keyword, category or department.',
      },
      {
        key: 'category',
        label: 'Category',
        required: false,
        type: 'string',
        choices: CATEGORIES,
        helpText: 'A plain-language category group.',
      },
      {
        key: 'region',
        label: 'Department',
        required: false,
        type: 'string',
        helpText: 'Colombian department name as published, for example Antioquia.',
      },
      {
        key: 'limit',
        label: 'Maximum results',
        required: false,
        type: 'integer',
        default: '10',
        helpText: 'How many of the most recent matching processes to return, from 1 to 20.',
      },
    ],
    outputFields: [
      { key: 'count', label: 'Results returned', type: 'integer' },
      { key: 'data_as_of', label: 'Data current to', type: 'datetime' },
      { key: 'freshness_note', label: 'Freshness note' },
      { key: 'results[]id', label: 'Tender — ID' },
      { key: 'results[]entity', label: 'Tender — contracting entity' },
      { key: 'results[]title', label: 'Tender — title' },
      { key: 'results[]category', label: 'Tender — category' },
      { key: 'results[]published_at', label: 'Tender — published at', type: 'datetime' },
      { key: 'results[]submission_deadline', label: 'Tender — submission deadline', type: 'datetime' },
      { key: 'results[]base_price', label: 'Tender — base price', type: 'number' },
      { key: 'credits_charged', label: 'Credits charged', type: 'integer' },
      { key: 'balance_after', label: 'Credit balance after', type: 'integer' },
    ],
    sample: {
      query: { q: null, category: 'salud', region: null },
      results: [
        {
          id: 'CO1.REQ.11536987',
          entity: 'UNIVERSIDAD DE ANTIOQUIA',
          title: '2001339527',
          category: 'salud',
          published_at: '2026-12-20T12:03:16.751+00:00',
          submission_deadline: null,
          base_price: null,
          currency: null,
        },
      ],
      count: 1,
      limit: 5,
      data_as_of: '2026-12-20T22:09:58.480Z',
      freshness_note:
        'Colombian public procurement data is published with a lag of about 4 days; data_as_of is the most recent publication date present in the register data behind this endpoint.',
      credits_charged: 20,
      balance_after: 930,
      latency_ms: 640,
    },
    perform,
  },
};
