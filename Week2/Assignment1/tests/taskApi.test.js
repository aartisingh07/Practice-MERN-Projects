import assert from 'node:assert/strict';
import test, { after, before, mock } from 'node:test';
import { createApp } from '../src/app.js';
import { Task } from '../src/models/Task.js';

let server;
let baseUrl;

before(async () => {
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

test('GET / returns API health info', async () => {
  const res = await fetch(`${baseUrl}/`);
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.ok(body.endpoints.createTask);
});

test('POST /api/tasks rejects empty title with 400', async () => {
  const res = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: '   ' }),
  });
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.equal(body.success, false);
  assert.match(body.message, /title is required/i);
});

test('POST /api/tasks creates a task and returns 201', async () => {
  const fakeTask = {
    _id: '675500000000000000000001',
    title: 'Write REST API tests',
    description: 'Verify Postman endpoints',
    completed: false,
    priority: 'high',
  };

  const stub = mock.method(Task, 'create', async () => fakeTask);

  try {
    const res = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Write REST API tests',
        description: 'Verify Postman endpoints',
        priority: 'high',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data._id, fakeTask._id);
    assert.equal(stub.mock.callCount(), 1);
  } finally {
    stub.mock.restore();
  }
});

test('GET /api/tasks returns filtered tasks', async () => {
  const fakeList = [
    { _id: '675500000000000000000001', title: 'Task A', completed: false, priority: 'high' },
  ];
  let capturedFilter = null;

  const stub = mock.method(Task, 'find', (filter) => {
    capturedFilter = filter;
    return {
      sort: async () => fakeList,
    };
  });

  try {
    const res = await fetch(`${baseUrl}/api/tasks?completed=false&priority=high&search=Task`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.count, 1);
    assert.equal(capturedFilter.completed, false);
    assert.equal(capturedFilter.priority, 'high');
    assert.ok(Array.isArray(capturedFilter.$or));
  } finally {
    stub.mock.restore();
  }
});

test('PUT /api/tasks/:id rejects invalid MongoDB ObjectId with 400', async () => {
  const res = await fetch(`${baseUrl}/api/tasks/not-a-valid-id`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed: true }),
  });
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.equal(body.success, false);
  assert.match(body.message, /Invalid task ID/i);
});

test('PUT /api/tasks/:id updates a task and returns 200', async () => {
  const id = '675500000000000000000001';
  const updated = { _id: id, title: 'Updated Task', completed: true, priority: 'low' };

  const stub = mock.method(Task, 'findByIdAndUpdate', async () => updated);

  try {
    const res = await fetch(`${baseUrl}/api/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Updated Task', completed: true, priority: 'low' }),
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.completed, true);
  } finally {
    stub.mock.restore();
  }
});

test('DELETE /api/tasks/:id deletes a task and returns 404 when missing', async () => {
  const id = '675500000000000000000001';
  const stubFound = mock.method(Task, 'findByIdAndDelete', async () => ({ _id: id, title: 'Deleted' }));

  try {
    const res = await fetch(`${baseUrl}/api/tasks/${id}`, { method: 'DELETE' });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
  } finally {
    stubFound.mock.restore();
  }

  const stubMissing = mock.method(Task, 'findByIdAndDelete', async () => null);
  try {
    const res = await fetch(`${baseUrl}/api/tasks/${id}`, { method: 'DELETE' });
    const body = await res.json();

    assert.equal(res.status, 404);
    assert.equal(body.success, false);
  } finally {
    stubMissing.mock.restore();
  }
});
