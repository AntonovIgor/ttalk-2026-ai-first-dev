import type { Container } from 'inversify';
import { TYPES } from '../../shared/types.js';
import { UserRepository } from './user.repository.js';
import { UserService } from './user.service.js';
import { UserController } from './user.controller.js';

export function loadUsersModule(container: Container): void {
  container.bind<UserRepository>(TYPES.UserRepository).to(UserRepository);
  container.bind<UserService>(TYPES.UserService).to(UserService);
  container.bind<UserController>(TYPES.UserController).to(UserController);
}
