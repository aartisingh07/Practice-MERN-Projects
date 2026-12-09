import assert from 'node:assert/strict';
import test, { after, before, mock } from 'node:test';
import { createApp } from '../src/app.js';
import { Task } from '../src/models/Task.js';
import { User } from '../src/models/User.js';
import { generateToken } from '../src/utils/jwt.js';

let server;
let baseUrl;

const USER_ID = '675500000000000000000501';
const TASK_ID = '675500000000000000000701';
const fakeUser = {
  _id: USER_ID,
  name: 'Aarti Singh',
  email: 'aarti@example.com',
  createdAt: new Date().toISOString(),
};

before(async () => {
  process.env.JWT_SECRET = 'test_week3_todo_secret';
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('GET /api/tasks blocks unauthenticated requests with 401', async () => {
  const res = await fetch(`${baseUrl}/api/tasks`);
  assert.equal(res.status, 401);
});

test('POST /api/auth/register creates user and returns JWT', async () => {
  const findStub = mock.method(User, 'findOne', async () => null);
  const createStub = mock.method(User, 'create', async () => fakeUser);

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

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.ok(body.token);
  } finally {
    findStub.mock.restore();
    createStub.mock.restore();
  }
});

test('POST /api/tasks and PATCH /api/tasks/:id/toggle work for authenticated user', async () => {
  const token = generateToken(fakeUser);
  const userStub = mock.method(User, 'findById', async () => fakeUser);
  const createStub = mock.method(Task, 'create', async (payload) => ({
    _id: TASK_ID,
    ...payload,
  }));

  try {
    const createRes = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title: 'Connect React UI', priority: 'high' }),
    });
    const createBody = await createRes.json();
    assert.equal(createRes.status, 201);
    assert.equal(createBody.data.user, USER_ID);
  } finally {
    createStub.mock.restore();
  }

  const taskDoc = {
    _id: TASK_ID,
    user: USER_ID,
    title: 'Connect React UI',
    completed: false,
    async save() {
      return this;
    },
  };
  const findTaskStub = mock.method(Task, 'findById', async () => taskDoc);

  try {
    const toggleRes = await fetch(`${baseUrl}/api/tasks/${TASK_ID}/toggle`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    const toggleBody = await toggleRes.json();
    assert.equal(toggleRes.status, 200);
    assert.equal(toggleBody.data.completed, true);
  } finally {
    findTaskStub.mock.restore();
    userStub.mock.restore();
  }
});
