'use strict';

const { post } = require('../lib/gateway');

// POST /v1/companies/uk-lookup — UK companies register data by exact
// company number or exact company name, including persons with
// significant control (PSC) and current officers.
const perform = async (z, bundle) => {
  const input = bundle.inputData || {};
  const companyNumber = (input.company_number || '').trim();
  const name = (input.name || '').trim();

  if (!companyNumber && !name) {
    throw new z.errors.Error(
      'Enter a UK company number or an exact company name so ONOMARK knows which company to look up.',
      'MissingInput',
      400
    );
  }

  const body = {};
  if (companyNumber) body.company_number = companyNumber;
  if (name) body.name = name;

  const envelope = await post(z, bundle, '/v1/companies/uk-lookup', body);
  const data = envelope.data || {};
  const company = data.company || {};

  // The gateway answer is returned as-is, plus flat copies of the main
  // company fields so they are easy to map in later Zap steps.
  return {
    found: Boolean(data.found),
    query: data.query || {},
    company_number: company.company_number || '',
    company_name: company.name || '',
    status: company.status || '',
    company_type: company.company_type || '',
    country_of_origin: company.country_of_origin || '',
    incorporation_date: company.incorporation_date || '',
    dissolution_date: company.dissolution_date || '',
    registered_office_address: company.registered_office_address || '',
    postcode: company.postcode || '',
    sic_activities: company.sic_activities || [],
    officers: company.officers || [],
    other_exact_matches: data.other_exact_matches || [],
    close_matches: data.close_matches || [],
    register_snapshot: data.register_snapshot || {},
    credits_charged: envelope.credits_charged,
    balance_after: envelope.balance_after,
    latency_ms: envelope.latency_ms,
  };
};

module.exports = {
  key: 'uk_company_lookup',
  noun: 'UK Company',
  display: {
    label: 'Look Up a UK Company',
    description:
      'Looks up a company in the UK register by number or exact name and returns its status, address, activities, persons with significant control and current officers.',
  },
  operation: {
    inputFields: [
      {
        key: 'company_number',
        label: 'Company number',
        required: false,
        type: 'string',
        helpText: 'Exact UK company number, for example 01611684. If you fill this in, it takes priority over the name.',
      },
      {
        key: 'name',
        label: 'Company name',
        required: false,
        type: 'string',
        helpText: 'Exact company name as registered, for example TESCO PLC. Fill in the number or the name — one of the two is required.',
      },
    ],
    outputFields: [
      { key: 'found', label: 'Found', type: 'boolean' },
      { key: 'company_number', label: 'Company number' },
      { key: 'company_name', label: 'Company name' },
      { key: 'status', label: 'Status' },
      { key: 'company_type', label: 'Company type' },
      { key: 'incorporation_date', label: 'Incorporation date', type: 'datetime' },
      { key: 'registered_office_address', label: 'Registered office address' },
      { key: 'postcode', label: 'Postcode' },
      { key: 'sic_activities[]', label: 'SIC activity' },
      { key: 'officers[]name', label: 'Officer — name' },
      { key: 'officers[]role', label: 'Officer — role' },
      { key: 'officers[]appointed_on', label: 'Officer — appointed on', type: 'datetime' },
      { key: 'close_matches[]name', label: 'Close match — name' },
      { key: 'credits_charged', label: 'Credits charged', type: 'integer' },
      { key: 'balance_after', label: 'Credit balance after', type: 'integer' },
    ],
    sample: {
      found: true,
      query: { company_number: '01611684', name: null },
      company_number: '01611684',
      company_name: 'TESCO (OVERSEAS) LIMITED',
      status: 'Liquidation',
      company_type: 'Private limited company',
      country_of_origin: 'United Kingdom',
      incorporation_date: '1982-02-05',
      dissolution_date: '',
      registered_office_address: '1 MORE LONDON PLACE, LONDON, SE1 2AF',
      postcode: 'SE1 2AF',
      sic_activities: ['70100 - Activities of head offices'],
      officers: [
        {
          name: 'TESCO SECRETARIES LIMITED',
          role: 'corporate-secretary',
          appointed_on: '2013-10-15',
          resigned_on: null,
        },
      ],
      other_exact_matches: [],
      close_matches: [],
      register_snapshot: { companies_as_of: '2026-12-24', companies_in_register: 5691194 },
      credits_charged: 50,
      balance_after: 950,
      latency_ms: 2400,
    },
    perform,
  },
};
