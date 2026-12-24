'use strict';

const zapier = require('zapier-platform-core');

const authentication = require('./authentication');
const trademarkCheck = require('./creates/trademark_check');
const ukCompanyLookup = require('./creates/uk_company_lookup');
const peSanctionsCheck = require('./creates/pe_sanctions_check');
const coTendersSearch = require('./creates/co_tenders_search');

// Adds the connected account's ONOMARK API key to every request.
// Keys start with `onmk_` and are created in the developer panel:
// https://onomark.com/developers/panel/
const includeApiKeyHeader = (request, z, bundle) => {
  if (bundle.authData && bundle.authData.api_key) {
    request.headers = request.headers || {};
    request.headers['x-api-key'] = bundle.authData.api_key;
  }
  return request;
};

const App = {
  version: require('./package.json').version,
  platformVersion: zapier.version,

  authentication,

  // Keep input data exactly as the user mapped it (no automatic
  // cleaning), so the gateway receives predictable values.
  flags: { cleanInputData: false },

  beforeRequest: [includeApiKeyHeader],
  afterResponse: [],

  creates: {
    [trademarkCheck.key]: trademarkCheck,
    [ukCompanyLookup.key]: ukCompanyLookup,
    [peSanctionsCheck.key]: peSanctionsCheck,
    [coTendersSearch.key]: coTendersSearch,
  },
};

module.exports = App;
