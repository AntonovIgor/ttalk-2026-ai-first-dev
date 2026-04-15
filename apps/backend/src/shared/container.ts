import 'reflect-metadata';
import { Container } from 'inversify';
import type { EntityManager } from '@mikro-orm/sqlite';
import { TYPES } from './types.js';
import { loadUsersModule } from '../modules/users/user.module.js';
import { load as loadCategories } from '../modules/categories/category.module.js';

export function buildContainer(em: EntityManager): Container {
  const container = new Container();

  container.bind<EntityManager>(TYPES.EntityManager).toConstantValue(em);

  loadUsersModule(container);
  loadCategories(container);

  return container;
}
