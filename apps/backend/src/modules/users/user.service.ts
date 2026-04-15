import { inject, injectable } from 'inversify';
import { TYPES } from '../../shared/types.js';
import type { IRepository } from '../../shared/interfaces/repository.interface.js';
import type { UserEntity } from './user.entity.js';
import type { CreateUserDto } from './dto/create-user.dto.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';

@injectable()
export class UserService {
  constructor(
    @inject(TYPES.UserRepository)
    private readonly userRepository: IRepository<UserEntity>,
  ) {}

  async getAll(): Promise<UserEntity[]> {
    return this.userRepository.findAll();
  }

  async getById(id: number): Promise<UserEntity | null> {
    return this.userRepository.findById(id);
  }

  async create(dto: CreateUserDto): Promise<UserEntity> {
    return this.userRepository.create(dto);
  }

  async update(id: number, dto: UpdateUserDto): Promise<UserEntity> {
    return this.userRepository.update(id, dto);
  }

  async delete(id: number): Promise<void> {
    return this.userRepository.delete(id);
  }
}
