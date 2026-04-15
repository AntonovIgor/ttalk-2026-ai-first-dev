import { inject, injectable } from 'inversify';
import type { EntityManager } from '@mikro-orm/sqlite';
import type { IRepository } from '../../shared/interfaces/repository.interface.js';
import { TYPES as SHARED_TYPES } from '../../shared/types.js';
import { CategoryEntity } from './category.entity.js';

@injectable()
export class CategoryRepository implements IRepository<CategoryEntity> {
  constructor(
    @inject(SHARED_TYPES.EntityManager) private readonly em: EntityManager,
  ) {}

  async findById(id: number): Promise<CategoryEntity | null> {
    return this.em.findOne(CategoryEntity, { id });
  }

  async findAll(): Promise<CategoryEntity[]> {
    return this.em.find(CategoryEntity, {});
  }

  async create(data: Partial<CategoryEntity>): Promise<CategoryEntity> {
    const entity = this.em.create(CategoryEntity, data as CategoryEntity);
    await this.em.persistAndFlush(entity);
    return entity;
  }

  async update(id: number, data: Partial<CategoryEntity>): Promise<CategoryEntity> {
    const entity = await this.em.findOneOrFail(CategoryEntity, { id });
    this.em.assign(entity, data);
    await this.em.flush();
    return entity;
  }

  async delete(id: number): Promise<void> {
    const entity = await this.em.findOneOrFail(CategoryEntity, { id });
    await this.em.removeAndFlush(entity);
  }
}
