import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { MikroORM } from '@mikro-orm/sqlite';
import { ReflectMetadataProvider } from '@mikro-orm/core';
import { UserEntity } from '../../src/modules/users/user.entity.js';
import { CategoryEntity } from '../../src/modules/categories/category.entity.js';
import { buildContainer } from '../../src/shared/container.js';
import { createApp } from '../../src/app.js';

let app: ReturnType<typeof createApp>;
let orm: MikroORM;

beforeAll(async () => {
  orm = await MikroORM.init({
    dbName: ':memory:',
    entities: [UserEntity, CategoryEntity],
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

describe('Categories API', () => {
  let createdId: number;

  it('POST /api/categories — creates category', async () => {
    const res = await request(app)
      .post('/api/categories')
      .send({ title: 'Electronics' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: 'Electronics' });
    expect(res.body.id).toBeDefined();
    createdId = res.body.id as number;
  });

  it('POST /api/categories — 400 on empty title', async () => {
    const res = await request(app)
      .post('/api/categories')
      .send({ title: '' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
  });

  it('POST /api/categories — 400 on missing title', async () => {
    const res = await request(app)
      .post('/api/categories')
      .send({});

    expect(res.status).toBe(400);
  });

  it('GET /api/categories — returns list', async () => {
    const res = await request(app).get('/api/categories');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/categories/:id — returns category', async () => {
    const res = await request(app).get(`/api/categories/${createdId}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: createdId, title: 'Electronics' });
  });

  it('GET /api/categories/:id — 404 for missing', async () => {
    const res = await request(app).get('/api/categories/9999');
    expect(res.status).toBe(404);
  });

  it('PUT /api/categories/:id — updates category', async () => {
    const res = await request(app)
      .put(`/api/categories/${createdId}`)
      .send({ title: 'Home Appliances' });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Home Appliances');
  });

  it('PUT /api/categories/:id — 404 for missing', async () => {
    const res = await request(app)
      .put('/api/categories/9999')
      .send({ title: 'Ghost' });

    expect(res.status).toBe(404);
  });

  it('DELETE /api/categories/:id — deletes category', async () => {
    const res = await request(app).delete(`/api/categories/${createdId}`);
    expect(res.status).toBe(204);
  });

  it('GET /api/categories/:id — 404 after delete', async () => {
    const res = await request(app).get(`/api/categories/${createdId}`);
    expect(res.status).toBe(404);
  });
});
