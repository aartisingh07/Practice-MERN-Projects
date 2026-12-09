import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { createApp } from '../src/app.js';

let server;
let baseUrl;
let tempRoot;

before(async () => {
  tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'week3-upload-test-'));
  const app = createApp({
    uploadsDir: path.join(tempRoot, 'uploads'),
    metadataFile: path.join(tempRoot, 'data', 'images.json'),
  });

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await fs.rm(tempRoot, { recursive: true, force: true });
});

test('POST /api/images/upload rejects requests without a file', async () => {
  const res = await fetch(`${baseUrl}/api/images/upload`, {
    method: 'POST',
    body: new FormData(),
  });
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.equal(body.success, false);
});

test('POST /api/images/upload rejects non-image files', async () => {
  const form = new FormData();
  form.append('image', new Blob(['plain text'], { type: 'text/plain' }), 'notes.txt');

  const res = await fetch(`${baseUrl}/api/images/upload`, {
    method: 'POST',
    body: form,
  });
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.equal(body.success, false);
  assert.match(body.message, /Only image files/i);
});

test('Upload, list, serve static file, and delete an image end-to-end', async () => {
  const pngBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const form = new FormData();
  form.append('title', 'Sample Badge');
  form.append('image', new Blob([pngBytes], { type: 'image/png' }), 'badge.png');

  const uploadRes = await fetch(`${baseUrl}/api/images/upload`, {
    method: 'POST',
    body: form,
  });
  const uploadBody = await uploadRes.json();

  assert.equal(uploadRes.status, 201);
  assert.equal(uploadBody.success, true);
  assert.equal(uploadBody.data.title, 'Sample Badge');
  assert.ok(uploadBody.data.url.startsWith('/uploads/'));

  const listRes = await fetch(`${baseUrl}/api/images`);
  const listBody = await listRes.json();
  assert.equal(listRes.status, 200);
  assert.equal(listBody.count, 1);

  const staticRes = await fetch(`${baseUrl}${uploadBody.data.url}`);
  assert.equal(staticRes.status, 200);

  const deleteRes = await fetch(`${baseUrl}/api/images/${uploadBody.data.id}`, {
    method: 'DELETE',
  });
  assert.equal(deleteRes.status, 200);

  const afterDeleteRes = await fetch(`${baseUrl}/api/images`);
  const afterDeleteBody = await afterDeleteRes.json();
  assert.equal(afterDeleteBody.count, 0);
});
