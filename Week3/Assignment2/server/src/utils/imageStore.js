import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Lightweight JSON-backed metadata store for uploaded image records.
 */
export class ImageStore {
  constructor(metadataFilePath) {
    this.metadataFilePath = metadataFilePath;
  }

  async readAll() {
    try {
      const raw = await fs.readFile(this.metadataFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      if (error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  async writeAll(items) {
    await fs.mkdir(path.dirname(this.metadataFilePath), { recursive: true });
    await fs.writeFile(
      this.metadataFilePath,
      JSON.stringify(items, null, 2),
      'utf8'
    );
  }

  async add(record) {
    const items = await this.readAll();
    const next = [record, ...items];
    await this.writeAll(next);
    return record;
  }

  async removeById(id) {
    const items = await this.readAll();
    const target = items.find((item) => item.id === id);
    if (!target) {
      return null;
    }
    const remaining = items.filter((item) => item.id !== id);
    await this.writeAll(remaining);
    return target;
  }
}
