import 'reflect-metadata';
import express, { type Router } from 'express';
import type { MikroORM } from '@mikro-orm/sqlite';
import { RequestContext } from '@mikro-orm/core';
import type { Container } from 'inversify';
import type { IController } from './shared/interfaces/controller.interface.js';
import { TYPES } from './shared/types.js';

export function createApp(container: Container, orm: MikroORM): express.Application {
  const app = express();

  app.use(express.json());

  // Создаём форк EntityManager для каждого запроса (MikroORM identity map)
  app.use((_req, _res, next) => {
    RequestContext.create(orm.em, next);
  });

  const apiRouter: Router = express.Router();

  const controllers: IController[] = [
    container.get<IController>(TYPES.UserController),
    container.get<IController>(TYPES.CategoryController),
  ];

  for (const controller of controllers) {
    controller.registerRoutes(apiRouter);
  }

  app.use('/api', apiRouter);

  return app;
}
