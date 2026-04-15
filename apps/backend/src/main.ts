import 'reflect-metadata';
import { MikroORM } from '@mikro-orm/sqlite';
import config from './database/mikro-orm.config.js';
import { buildContainer } from './shared/container.js';
import { createApp } from './app.js';

const PORT = Number(process.env['PORT'] ?? 3000);

async function bootstrap(): Promise<void> {
  const orm = await MikroORM.init(config);
  const generator = orm.getSchemaGenerator();
  await generator.ensureDatabase();
  await generator.updateSchema();

  const container = buildContainer(orm.em);
  const app = createApp(container, orm);

  app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}

bootstrap().catch(console.error);
