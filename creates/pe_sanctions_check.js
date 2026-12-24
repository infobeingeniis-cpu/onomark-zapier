'use strict';

const { post, unwrap } = require('../lib/gateway');

// POST /v1/compliance/pe-sanctions — a person or company checked
// against the five official Peruvian debarment and sanctions lists.
const perform = async (z, bundle) => {
  const input = bundle.inputData || {};
  const document = (input.document || '').trim();
  const name = (input.name || '').trim();

  if (!document && !name) {
    throw new z.errors.Error(
      'Enter a document number (RUC or DNI) or a name so ONOMARK knows who to check against the Peru debarment lists.',
      'MissingInput',
      400
    );
  }

  const body = {};
  if (document) body.document = document;
  if (name) body.name = name;

  const envelope = await post(z, bundle, '/v1/compliance/pe-sanctions', body);
  return unwrap(envelope);
};

module.exports = {
  key: 'pe_sanctions_check',
  noun: 'Peru Debarment Check',
  display: {
    label: 'Check Peru Debarment Lists',
    description:
      'Checks a person or company, by document number or name, against the five official Peruvian debarment and sanctions lists and returns a match verdict.',
  },
  operation: {
    inputFields: [
      {
        key: 'document',
        label: 'Document number',
        required: false,
        type: 'string',
        helpText: 'Peruvian RUC or DNI number. Fill in the document or the name — one of the two is required.',
      },
      {
        key: 'name',
        label: 'Name',
        required: false,
        type: 'string',
        helpText: 'Person or company name. Case and accents are ignored.',
      },
    ],
    outputFields: [
      { key: 'verdict', label: 'Verdict' },
      { key: 'matches[]name', label: 'Match — name' },
      { key: 'matches[]document', label: 'Match — document' },
      { key: 'matches[]list', label: 'Match — list' },
      { key: 'matches[]reason', label: 'Match — reason' },
      { key: 'possible_matches[]name', label: 'Possible match — name' },
      { key: 'possible_matches[]list', label: 'Possible match — list' },
      { key: 'lists_checked[]list_id', label: 'List checked' },
      { key: 'lists_checked[]records', label: 'List records', type: 'integer' },
      { key: 'credits_charged', label: 'Credits charged', type: 'integer' },
      { key: 'balance_after', label: 'Credit balance after', type: 'integer' },
    ],
    sample: {
      query: { document: '20100994128', name: null },
      verdict: 'match',
      matches: [
        {
          name: 'CONSTRUCTORA DOS DE MAYO S.A.',
          document: '20100994128',
          list: 'Proveedores sancionados con inhabilitación vigente (TCE)',
          reason: 'RESCISION ADMINISTRATIVA DEL CONTRATO',
          matched_by: 'doc',
        },
      ],
      possible_matches: [],
      lists_checked: [
        { list_id: 'tce_inhabilitacion', records: 9815, data_as_of: '2026-12-19' },
      ],
      credits_charged: 20,
      balance_after: 910,
      latency_ms: 1500,
    },
    perform,
  },
};
