import type { Container } from 'inversify';
import { TYPES } from '../../shared/types.js';
import { CategoryRepository } from './category.repository.js';
import { CategoryService } from './category.service.js';
import { CategoryController } from './category.controller.js';

export function load(container: Container): void {
  container.bind(TYPES.CategoryRepository).to(CategoryRepository).inSingletonScope();
  container.bind(TYPES.CategoryService).to(CategoryService).inSingletonScope();
  container.bind(TYPES.CategoryController).to(CategoryController).inSingletonScope();
}
