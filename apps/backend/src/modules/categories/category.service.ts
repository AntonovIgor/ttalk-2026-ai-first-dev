import { inject, injectable } from 'inversify';
import type { IRepository } from '../../shared/interfaces/repository.interface.js';
import { TYPES } from '../../shared/types.js';
import type { CategoryEntity } from './category.entity.js';
import type { CreateCategoryDto } from './dto/create-category.dto.js';
import type { UpdateCategoryDto } from './dto/update-category.dto.js';

@injectable()
export class CategoryService {
  constructor(
    @inject(TYPES.CategoryRepository)
    private readonly categoryRepository: IRepository<CategoryEntity>,
  ) {}

  async findAll(): Promise<CategoryEntity[]> {
    return this.categoryRepository.findAll();
  }

  async findById(id: number): Promise<CategoryEntity | null> {
    return this.categoryRepository.findById(id);
  }

  async create(dto: CreateCategoryDto): Promise<CategoryEntity> {
    return this.categoryRepository.create(dto);
  }

  async update(id: number, dto: UpdateCategoryDto): Promise<CategoryEntity> {
    return this.categoryRepository.update(id, dto);
  }

  async delete(id: number): Promise<void> {
    return this.categoryRepository.delete(id);
  }
}
