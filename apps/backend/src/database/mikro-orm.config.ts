import { defineConfig } from '@mikro-orm/sqlite';
import { TsMorphMetadataProvider } from '@mikro-orm/reflection';
import { UserEntity } from '../modules/users/user.entity.js';

export default defineConfig({
  dbName: process.env['DB_NAME'] ?? 'database.db',
  entities: [UserEntity],
  metadataProvider: TsMorphMetadataProvider,
  debug: process.env['NODE_ENV'] !== 'production',
});
