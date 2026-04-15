import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { MikroORM } from '@mikro-orm/sqlite';
import { ReflectMetadataProvider } from '@mikro-orm/core';
import { UserEntity } from '../../src/modules/users/user.entity.js';
import { buildContainer } from '../../src/shared/container.js';
import { createApp } from '../../src/app.js';

let app: ReturnType<typeof createApp>;
let orm: MikroORM;

beforeAll(async () => {
  orm = await MikroORM.init({
    dbName: ':memory:',
    entities: [UserEntity],
    metadataProvider: ReflectMetadataProvider,
    debug: false,
  });
  await orm.getSchemaGenerator().createSchema();

  const container = buildContainer(orm.em.fork());
  app = createApp(container, orm);
});

afterAll(async () => {
  await orm.close();
});

describe('Users API', () => {
  let createdId: number;

  it('POST /api/users — creates user', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Alice', email: 'alice@example.com' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Alice', email: 'alice@example.com' });
    createdId = res.body.id as number;
  });

  it('GET /api/users — returns list', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('GET /api/users/:id — returns user', async () => {
    const res = await request(app).get(`/api/users/${createdId}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: createdId });
  });

  it('PUT /api/users/:id — updates user', async () => {
    const res = await request(app)
      .put(`/api/users/${createdId}`)
      .send({ name: 'Alice Updated' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Alice Updated');
  });

  it('DELETE /api/users/:id — deletes user', async () => {
    const res = await request(app).delete(`/api/users/${createdId}`);
    expect(res.status).toBe(204);
  });

  it('GET /api/users/:id — 404 after delete', async () => {
    const res = await request(app).get(`/api/users/${createdId}`);
    expect(res.status).toBe(404);
  });
});
