import assert from 'node:assert/strict';
import test, { after, before, mock } from 'node:test';
import { createApp } from '../src/app.js';
import { Activity } from '../src/models/Activity.js';
import { Board } from '../src/models/Board.js';
import { Card } from '../src/models/Card.js';
import { List } from '../src/models/List.js';
import { User } from '../src/models/User.js';
import { generateToken } from '../src/utils/jwt.js';

let server;
let baseUrl;

const ADMIN_ID = '675500000000000000001001';
const MANAGER_ID = '675500000000000000001002';
const MEMBER_ID = '675500000000000000001003';
const VIEWER_ID = '675500000000000000001004';
const BOARD_ID = '675500000000000000002001';
const LIST_A_ID = '675500000000000000003001';
const LIST_B_ID = '675500000000000000003002';
const CARD_ID = '675500000000000000004001';

const usersById = {
  [ADMIN_ID]: { _id: ADMIN_ID, name: 'Admin User', email: 'admin@test.dev', role: 'admin' },
  [MANAGER_ID]: { _id: MANAGER_ID, name: 'Manager User', email: 'mgr@test.dev', role: 'manager' },
  [MEMBER_ID]: { _id: MEMBER_ID, name: 'Member User', email: 'mem@test.dev', role: 'member' },
  [VIEWER_ID]: { _id: VIEWER_ID, name: 'Viewer User', email: 'view@test.dev', role: 'viewer' },
};

const sampleBoard = {
  _id: BOARD_ID,
  title: 'Internship Capstone',
  owner: ADMIN_ID,
  members: [
    { user: ADMIN_ID, role: 'admin' },
    { user: MANAGER_ID, role: 'manager' },
    { user: MEMBER_ID, role: 'member' },
    { user: VIEWER_ID, role: 'viewer' },
  ],
};

before(async () => {
  process.env.JWT_SECRET = 'test_week4_pm_secret';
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

test('POST /api/boards rejects viewer workspace role with 403', async () => {
  const token = generateToken(usersById[VIEWER_ID]);
  const userStub = mock.method(User, 'findById', async (id) => usersById[id]);

  try {
    const res = await fetch(`${baseUrl}/api/boards`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title: 'Unauthorized Board' }),
    });
    assert.equal(res.status, 403);
  } finally {
    userStub.mock.restore();
  }
});

test('RBAC blocks viewer from creating cards and blocks member from creating lists', async () => {
  const viewerToken = generateToken(usersById[VIEWER_ID]);
  const memberToken = generateToken(usersById[MEMBER_ID]);

  const userStub = mock.method(User, 'findById', async (id) => usersById[id]);
  const boardStub = mock.method(Board, 'findById', async () => sampleBoard);

  try {
    // Viewer cannot create cards (requires member+)
    const viewerCardRes = await fetch(`${baseUrl}/api/boards/${BOARD_ID}/cards`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${viewerToken}`,
      },
      body: JSON.stringify({ listId: LIST_A_ID, title: 'Blocked Card' }),
    });
    assert.equal(viewerCardRes.status, 403);

    // Member cannot create lists (requires manager+)
    const memberListRes = await fetch(`${baseUrl}/api/boards/${BOARD_ID}/lists`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({ title: 'Blocked List' }),
    });
    assert.equal(memberListRes.status, 403);

    // Member cannot delete board (requires admin)
    const memberDeleteBoardRes = await fetch(`${baseUrl}/api/boards/${BOARD_ID}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    assert.equal(memberDeleteBoardRes.status, 403);
  } finally {
    userStub.mock.restore();
    boardStub.mock.restore();
  }
});

test('PATCH /api/boards/:boardId/cards/:cardId/move persists drag-and-drop across lists', async () => {
  const memberToken = generateToken(usersById[MEMBER_ID]);

  const cardDoc = {
    _id: CARD_ID,
    board: BOARD_ID,
    list: LIST_A_ID,
    title: 'Drag Me',
    position: 0,
    async save() {
      return this;
    },
  };

  const userStub = mock.method(User, 'findById', async (id) => usersById[id]);
  const boardStub = mock.method(Board, 'findById', async () => sampleBoard);
  const cardFindOneStub = mock.method(Card, 'findOne', async () => cardDoc);
  const listFindOneStub = mock.method(List, 'findOne', async () => ({
    _id: LIST_B_ID,
    board: BOARD_ID,
    title: 'In Progress',
  }));
  const activityStub = mock.method(Activity, 'create', async () => ({}));

  let findCall = 0;
  const cardFindStub = mock.method(Card, 'find', () => {
    findCall += 1;
    if (findCall === 1) {
      // Target list other cards
      return { sort: async () => [] };
    }
    if (findCall === 2) {
      // Source list remaining cards
      return { sort: async () => [] };
    }
    // Final populated board cards return
    return {
      populate: () => ({
        sort: async () => [cardDoc],
      }),
    };
  });

  try {
    const res = await fetch(
      `${baseUrl}/api/boards/${BOARD_ID}/cards/${CARD_ID}/move`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${memberToken}`,
        },
        body: JSON.stringify({ targetListId: LIST_B_ID, newPosition: 0 }),
      }
    );
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(cardDoc.list, LIST_B_ID);
    assert.equal(cardDoc.position, 0);
  } finally {
    userStub.mock.restore();
    boardStub.mock.restore();
    cardFindOneStub.mock.restore();
    listFindOneStub.mock.restore();
    cardFindStub.mock.restore();
    activityStub.mock.restore();
  }
});
