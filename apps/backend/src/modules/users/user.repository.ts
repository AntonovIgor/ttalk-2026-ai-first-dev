import { inject, injectable } from 'inversify';
import type { EntityManager } from '@mikro-orm/sqlite';
import type { IRepository } from '../../shared/interfaces/repository.interface.js';
import { TYPES } from '../../shared/types.js';
import { UserEntity } from './user.entity.js';

@injectable()
export class UserRepository implements IRepository<UserEntity> {
  constructor(
    @inject(TYPES.EntityManager) private readonly em: EntityManager,
  ) {}

  async findById(id: number): Promise<UserEntity | null> {
    return this.em.findOne(UserEntity, { id });
  }

  async findAll(): Promise<UserEntity[]> {
    return this.em.find(UserEntity, {});
  }

  async create(data: Partial<UserEntity>): Promise<UserEntity> {
    const user = this.em.create(UserEntity, data as UserEntity);
    await this.em.persistAndFlush(user);
    return user;
  }

  async update(id: number, data: Partial<UserEntity>): Promise<UserEntity> {
    const user = await this.findById(id);
    if (!user) throw new Error(`User with id ${id} not found`);

    const patch = Object.fromEntries(
      Object.entries(data).filter(([, v]) => v !== undefined),
    ) as Partial<UserEntity>;

    this.em.assign(user, patch);
    await this.em.flush();
    return user;
  }

  async delete(id: number): Promise<void> {
    const user = await this.findById(id);
    if (!user) throw new Error(`User with id ${id} not found`);
    await this.em.removeAndFlush(user);
  }
}
