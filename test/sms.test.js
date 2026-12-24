const test = require('node:test');
const assert = require('node:assert/strict');
const { sendSms } = require('../src/services/sms');

test('configured SMS provider receives an authenticated JSON message', async () => {
  const previous = {
    provider: process.env.SMS_PROVIDER,
    url: process.env.SMS_API_URL,
    key: process.env.SMS_API_KEY,
    fetch: global.fetch
  };
  let request;
  process.env.SMS_PROVIDER = 'test-provider';
  process.env.SMS_API_URL = 'https://sms.example.test/send';
  process.env.SMS_API_KEY = 'test-key';
  global.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, json: async () => ({ id: 'message-1' }) };
  };

  try {
    const result = await sendSms('9876543210', 'A portal notification.');
    assert.equal(request.url, 'https://sms.example.test/send');
    assert.equal(request.options.headers.Authorization, 'Bearer test-key');
    assert.deepEqual(JSON.parse(request.options.body), {
      to: '9876543210',
      message: 'A portal notification.'
    });
    assert.deepEqual(result, { status: 'SENT', providerId: 'message-1' });
  } finally {
    process.env.SMS_PROVIDER = previous.provider;
    process.env.SMS_API_URL = previous.url;
    process.env.SMS_API_KEY = previous.key;
    global.fetch = previous.fetch;
  }
});
