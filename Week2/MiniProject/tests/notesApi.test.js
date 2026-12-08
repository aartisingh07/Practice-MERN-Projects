import assert from 'node:assert/strict';
import test, { after, before, mock } from 'node:test';
import { createApp } from '../src/app.js';
import { Note } from '../src/models/Note.js';
import { User } from '../src/models/User.js';
import { generateToken } from '../src/utils/jwt.js';

let server;
let baseUrl;

const USER_ID = '675500000000000000000101';
const OTHER_USER_ID = '675500000000000000000202';
const NOTE_ID = '675500000000000000000901';

const fakeUser = {
  _id: USER_ID,
  name: 'Aarti Singh',
  email: 'aarti@example.com',
  createdAt: new Date().toISOString(),
};

before(async () => {
  process.env.JWT_SECRET = 'test_notes_jwt_secret';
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

test('GET /api/notes rejects unauthenticated requests with 401', async () => {
  const res = await fetch(`${baseUrl}/api/notes`);
  const body = await res.json();

  assert.equal(res.status, 401);
  assert.equal(body.success, false);
});

test('POST /api/notes creates a note for authenticated user', async () => {
  const token = generateToken(fakeUser);
  const userStub = mock.method(User, 'findById', async () => fakeUser);
  const noteStub = mock.method(Note, 'create', async (payload) => ({
    _id: NOTE_ID,
    ...payload,
  }));

  try {
    const res = await fetch(`${baseUrl}/api/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'JWT Security Checklist',
        content: 'Verify Bearer token and resource ownership.',
        category: 'Backend',
        tags: ['JWT', 'Express'],
        pinned: true,
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.user, USER_ID);
    assert.equal(body.data.pinned, true);
  } finally {
    userStub.mock.restore();
    noteStub.mock.restore();
  }
});

test('GET /api/notes scopes query to authenticated user and filters', async () => {
  const token = generateToken(fakeUser);
  let capturedFilter = null;

  const userStub = mock.method(User, 'findById', async () => fakeUser);
  const findStub = mock.method(Note, 'find', (filter) => {
    capturedFilter = filter;
    return {
      sort: async () => [
        { _id: NOTE_ID, user: USER_ID, title: 'JWT Note', content: 'Body' },
      ],
    };
  });

  try {
    const res = await fetch(`${baseUrl}/api/notes?category=Backend&search=JWT`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.count, 1);
    assert.equal(capturedFilter.user, USER_ID);
    assert.equal(capturedFilter.category, 'Backend');
    assert.ok(Array.isArray(capturedFilter.$or));
  } finally {
    userStub.mock.restore();
    findStub.mock.restore();
  }
});

test('GET /api/notes/:id returns 403 if note belongs to another user', async () => {
  const token = generateToken(fakeUser);
  const userStub = mock.method(User, 'findById', async () => fakeUser);
  const findByIdStub = mock.method(Note, 'findById', async () => ({
    _id: NOTE_ID,
    user: OTHER_USER_ID,
    title: 'Private Note',
  }));

  try {
    const res = await fetch(`${baseUrl}/api/notes/${NOTE_ID}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await res.json();

    assert.equal(res.status, 403);
    assert.equal(body.success, false);
  } finally {
    userStub.mock.restore();
    findByIdStub.mock.restore();
  }
});

test('PUT /api/notes/:id updates an owned note', async () => {
  const token = generateToken(fakeUser);
  const noteDoc = {
    _id: NOTE_ID,
    user: USER_ID,
    title: 'Old Title',
    content: 'Old Content',
    tags: [],
    async save() {
      return this;
    },
  };

  const userStub = mock.method(User, 'findById', async () => fakeUser);
  const findByIdStub = mock.method(Note, 'findById', async () => noteDoc);

  try {
    const res = await fetch(`${baseUrl}/api/notes/${NOTE_ID}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'New Title',
        tags: ['Express', 'MongoDB'],
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.title, 'New Title');
    assert.deepEqual(body.data.tags, ['Express', 'MongoDB']);
  } finally {
    userStub.mock.restore();
    findByIdStub.mock.restore();
  }
});

test('DELETE /api/notes/:id deletes an owned note', async () => {
  const token = generateToken(fakeUser);
  let deleted = false;
  const noteDoc = {
    _id: NOTE_ID,
    user: USER_ID,
    title: 'Note to delete',
    async deleteOne() {
      deleted = true;
    },
  };

  const userStub = mock.method(User, 'findById', async () => fakeUser);
  const findByIdStub = mock.method(Note, 'findById', async () => noteDoc);

  try {
    const res = await fetch(`${baseUrl}/api/notes/${NOTE_ID}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(deleted, true);
  } finally {
    userStub.mock.restore();
    findByIdStub.mock.restore();
  }
});
