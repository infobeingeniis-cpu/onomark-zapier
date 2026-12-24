'use strict';

// Shared client for the ONOMARK gateway.
// Every endpoint is a POST with a JSON body, authenticated with the
// `x-api-key` header (added by the app's beforeRequest hook), and every
// successful answer uses the same envelope:
//   { data: {...}, credits_charged, balance_after, latency_ms }
// Error bodies look like { error: 'invalid_key', detail: '...' }.

const BASE_URL =
  'https://nqnqpbusjrsartwjfznu.supabase.co/functions/v1/onomark-gateway';

const PANEL_URL = 'https://onomark.com/developers/panel/';

const friendlyHttpError = (z, status, json) => {
  const code = (json && json.error) || '';
  const detail = (json && json.detail) || '';

  if (status === 401 || status === 403 || code === 'invalid_key' ||
      code === 'missing_or_invalid_api_key' || code === 'key_revoked') {
    return new z.errors.Error(
      'Your ONOMARK API key does not appear to be valid. Copy a current key ' +
        `from your ONOMARK developer panel (${PANEL_URL}) and reconnect your account.`,
      'AuthenticationError',
      status
    );
  }
  if (status === 402 || code === 'insufficient_credits') {
    // Not a broken Zap: the account simply cannot pay for this call.
    return new z.errors.HaltedError(
      'Your ONOMARK account does not have enough credits for this check. ' +
        `Top up or switch on auto-recharge in your ONOMARK panel (${PANEL_URL}), then run the Zap again.`
    );
  }
  if (status === 429) {
    return new z.errors.Error(
      'ONOMARK rate limit reached. Wait a moment and run the Zap again.',
      'RateLimited',
      429
    );
  }
  if (status === 502 || code === 'source_unavailable') {
    return new z.errors.Error(
      'The official register source did not respond, so this check could not ' +
        'be completed. The charge was fully refunded. Please try again.',
      'SourceUnavailable',
      502
    );
  }
  if (status === 400) {
    return new z.errors.Error(
      detail || `ONOMARK rejected the request (${code || 'bad request'}). Check the step's inputs and try again.`,
      'BadRequest',
      400
    );
  }
  return new z.errors.Error(
    detail || `ONOMARK returned an unexpected error (HTTP ${status}). Please try again, or contact support@onomark.com.`,
    'GatewayError',
    status
  );
};

// POST to a gateway endpoint and return the parsed envelope.
// Throws a Zapier-friendly error for every non-2xx status.
const post = async (z, bundle, path, body) => {
  const response = await z.request({
    url: `${BASE_URL}${path}`,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    skipThrowForStatus: true,
  });
  const json = response.json || {};
  if (response.status >= 200 && response.status < 300) {
    return json;
  }
  throw friendlyHttpError(z, response.status, json);
};

// Flatten the envelope: result fields first, billing fields alongside.
const unwrap = (envelope) => ({
  ...(envelope.data || {}),
  credits_charged: envelope.credits_charged,
  balance_after: envelope.balance_after,
  latency_ms: envelope.latency_ms,
});

module.exports = { BASE_URL, PANEL_URL, post, unwrap, friendlyHttpError };
