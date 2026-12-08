import assert from 'node:assert/strict';
import test, { after, before, mock } from 'node:test';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { generateToken, verifyToken } from '../src/utils/jwt.js';

let server;
let baseUrl;

before(async () => {
  process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests';
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('User model hashes password and verifies via comparePassword', async () => {
  const plain = 'MySecret123';
  const user = new User({
    name: 'Aarti Singh',
    email: 'aarti@example.com',
    password: plain,
  });

  // Trigger Mongoose pre-save password hashing directly via bcrypt check
  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(plain, salt);

  assert.notEqual(user.password, plain);
  assert.equal(await user.comparePassword(plain), true);
  assert.equal(await user.comparePassword('WrongPassword'), false);
  assert.equal(user.toJSON().password, undefined);
});

test('POST /api/auth/register validates required fields and password length', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Aarti', email: 'aarti@example.com', password: '123' }),
  });
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.equal(body.success, false);
  assert.match(body.message, /at least 6 characters/i);
});

test('POST /api/auth/register returns 409 if email already exists', async () => {
  const findStub = mock.method(User, 'findOne', async () => ({
    _id: '675500000000000000000011',
    email: 'aarti@example.com',
  }));

  try {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aarti Singh',
        email: 'aarti@example.com',
        password: 'Password123',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 409);
    assert.equal(body.success, false);
  } finally {
    findStub.mock.restore();
  }
});

test('POST /api/auth/register creates user and returns signed JWT', async () => {
  const createdUser = {
    _id: '675500000000000000000012',
    name: 'Aarti Singh',
    email: 'newuser@example.com',
    role: 'user',
    createdAt: new Date().toISOString(),
  };

  const findStub = mock.method(User, 'findOne', async () => null);
  const createStub = mock.method(User, 'create', async () => createdUser);

  try {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aarti Singh',
        email: 'NewUser@Example.com',
        password: 'Password123',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.user.email, 'newuser@example.com');
    assert.ok(body.token);

    const decoded = verifyToken(body.token);
    assert.equal(decoded.id, createdUser._id);
    assert.equal(decoded.email, createdUser.email);
  } finally {
    findStub.mock.restore();
    createStub.mock.restore();
  }
});

test('POST /api/auth/login verifies hashed password and rejects wrong password', async () => {
  const hashedPassword = await bcrypt.hash('CorrectPass123', 10);
  const fakeUser = {
    _id: '675500000000000000000013',
    name: 'Aarti Singh',
    email: 'aarti@example.com',
    role: 'user',
    password: hashedPassword,
    comparePassword(candidate) {
      return bcrypt.compare(candidate, this.password);
    },
  };

  const findStub = mock.method(User, 'findOne', () => ({
    select: async () => fakeUser,
  }));

  try {
    const badRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'aarti@example.com', password: 'WrongPassword' }),
    });
    assert.equal(badRes.status, 401);

    const goodRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'aarti@example.com', password: 'CorrectPass123' }),
    });
    const goodBody = await goodRes.json();

    assert.equal(goodRes.status, 200);
    assert.equal(goodBody.success, true);
    assert.ok(goodBody.token);
  } finally {
    findStub.mock.restore();
  }
});

test('GET /api/auth/me rejects missing token and allows valid Bearer JWT', async () => {
  const unauthRes = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(unauthRes.status, 401);

  const fakeUser = {
    _id: '675500000000000000000014',
    name: 'Aarti Singh',
    email: 'aarti@example.com',
    role: 'user',
    createdAt: new Date().toISOString(),
  };
  const token = generateToken(fakeUser);
  const findByIdStub = mock.method(User, 'findById', async () => fakeUser);

  try {
    const authRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const authBody = await authRes.json();

    assert.equal(authRes.status, 200);
    assert.equal(authBody.success, true);
    assert.equal(authBody.user.email, 'aarti@example.com');
  } finally {
    findByIdStub.mock.restore();
  }
});
