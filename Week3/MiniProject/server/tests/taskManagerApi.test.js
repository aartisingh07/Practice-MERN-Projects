import assert from 'node:assert/strict';
import test, { after, before, mock } from 'node:test';
import { createApp } from '../src/app.js';
import { Task } from '../src/models/Task.js';
import { User } from '../src/models/User.js';
import { generateToken } from '../src/utils/jwt.js';

let server;
let baseUrl;

const USER_ID = '675500000000000000000801';
const TASK_ID = '675500000000000000000851';

const fakeUser = {
  _id: USER_ID,
  name: 'Aarti Singh',
  email: 'aarti@example.com',
  createdAt: new Date().toISOString(),
};

before(async () => {
  process.env.JWT_SECRET = 'test_week3_miniproject_secret';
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

test('GET /api/tasks rejects unauthenticated access with 401', async () => {
  const res = await fetch(`${baseUrl}/api/tasks`);
  assert.equal(res.status, 401);
});

test('GET /api/tasks applies status, priority, category, and search filters', async () => {
  const token = generateToken(fakeUser);
  let capturedFilter = null;

  const userStub = mock.method(User, 'findById', async () => fakeUser);
  const findStub = mock.method(Task, 'find', (filter) => {
    capturedFilter = filter;
    return {
      sort: async () => [],
    };
  });

  try {
    const res = await fetch(
      `${baseUrl}/api/tasks?status=in_progress&priority=high&category=Work&search=API`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(capturedFilter.user, USER_ID);
    assert.equal(capturedFilter.status, 'in_progress');
    assert.equal(capturedFilter.priority, 'high');
    assert.equal(capturedFilter.category, 'Work');
    assert.ok(Array.isArray(capturedFilter.$or));
  } finally {
    userStub.mock.restore();
    findStub.mock.restore();
  }
});

test('PATCH /api/tasks/:id/status transitions task status and validates enum', async () => {
  const token = generateToken(fakeUser);
  const userStub = mock.method(User, 'findById', async () => fakeUser);

  const badRes = await fetch(`${baseUrl}/api/tasks/${TASK_ID}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status: 'invalid_stage' }),
  });
  assert.equal(badRes.status, 400);

  const taskDoc = {
    _id: TASK_ID,
    user: USER_ID,
    title: 'Ship Mini Project',
    status: 'todo',
    async save() {
      return this;
    },
  };
  const findTaskStub = mock.method(Task, 'findById', async () => taskDoc);

  try {
    const okRes = await fetch(`${baseUrl}/api/tasks/${TASK_ID}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: 'done' }),
    });
    const okBody = await okRes.json();

    assert.equal(okRes.status, 200);
    assert.equal(okBody.data.status, 'done');
  } finally {
    findTaskStub.mock.restore();
    userStub.mock.restore();
  }
});
