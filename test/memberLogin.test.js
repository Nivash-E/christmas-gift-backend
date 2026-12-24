const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const pool = require('../src/config/db');

const eligibleMember = { id: 'member-id', is_eligible: 1 };
let currentMember = eligibleMember;
let createdMember;
let server;
let baseUrl;
let originalExecute;

test.before(async () => {
  process.env.JWT_SECRET = 'member-login-test-secret-with-more-than-32-characters';
  originalExecute = pool.execute;
  pool.execute = async (query, params) => {
    if (query.includes('SELECT id,is_eligible FROM members')) {
      return [[currentMember].filter(Boolean), []];
    }
    if (query.includes('INSERT INTO members')) {
      createdMember = params;
      currentMember = { id: params.id, is_eligible: 1 };
      return [{ affectedRows: 1 }, []];
    }
    return [{ affectedRows: 1 }, []];
  };
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  pool.execute = originalExecute;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

test('registered eligible member signs in with mobile number and receives a session', async () => {
  currentMember = eligibleMember;
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile: '9876543210' })
  });

  assert.equal(response.status, 200);
  assert.match(response.headers.get('set-cookie'), /member_session=/);
  assert.deepEqual(await response.json(), { message: 'Login successful.' });
});

test('unknown mobile numbers are prompted to register before signing in', async () => {
  currentMember = null;
  const unknownResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile: '9876543210' })
  });
  assert.equal(unknownResponse.status, 409);
  assert.deepEqual(await unknownResponse.json(), {
    code: 'REGISTRATION_REQUIRED',
    error: 'Enter your name and voting location to create an account.'
  });

  const registrationResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mobile: '9876543210',
      fullName: 'New Member',
      votingLocationName: 'North Zone'
    })
  });
  assert.equal(registrationResponse.status, 200);
  assert.match(registrationResponse.headers.get('set-cookie'), /member_session=/);
  assert.equal(createdMember.fullName, 'New Member');
  assert.equal(createdMember.mobile, '9876543210');
  assert.equal(createdMember.votingLocationName, 'North Zone');

  currentMember = { id: 'member-id', is_eligible: 0 };
  const ineligibleResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile: '9876543210' })
  });
  assert.equal(ineligibleResponse.status, 403);
});

test('old OTP endpoints are no longer available', async () => {
  const response = await fetch(`${baseUrl}/api/auth/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile: '9876543210' })
  });

  assert.equal(response.status, 404);
});
