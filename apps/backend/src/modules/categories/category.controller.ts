import { inject, injectable } from 'inversify';
import type { Router, Request, Response } from 'express';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import type { IController } from '../../shared/interfaces/controller.interface.js';
import { TYPES } from '../../shared/types.js';
import type { CategoryService } from './category.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

@injectable()
export class CategoryController implements IController {
  constructor(
    @inject(TYPES.CategoryService)
    private readonly categoryService: CategoryService,
  ) {}

  registerRoutes(router: Router): void {
    router.get('/categories', this.findAll.bind(this));
    router.get('/categories/:id', this.findById.bind(this));
    router.post('/categories', this.create.bind(this));
    router.put('/categories/:id', this.update.bind(this));
    router.delete('/categories/:id', this.delete.bind(this));
  }

  private async findAll(_req: Request, res: Response): Promise<void> {
    const items = await this.categoryService.findAll();
    res.json(items);
  }

  private async findById(req: Request, res: Response): Promise<void> {
    const id = Number(req.params['id']);
    const item = await this.categoryService.findById(id);
    if (!item) {
      res.status(404).json({ message: 'Category not found' });
      return;
    }
    res.json(item);
  }

  private async create(req: Request, res: Response): Promise<void> {
    const dto = plainToInstance(CreateCategoryDto, req.body as Record<string, unknown>);
    const errors = await validate(dto);
    if (errors.length > 0) {
      res.status(400).json({
        message: 'Validation failed',
        errors: errors.map((e) => ({ property: e.property, constraints: e.constraints })),
      });
      return;
    }
    const item = await this.categoryService.create(dto);
    res.status(201).json(item);
  }

  private async update(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params['id']);
      const dto = plainToInstance(UpdateCategoryDto, req.body as Record<string, unknown>);
      const errors = await validate(dto);
      if (errors.length > 0) {
        res.status(400).json({
          message: 'Validation failed',
          errors: errors.map((e) => ({ property: e.property, constraints: e.constraints })),
        });
        return;
      }
      const item = await this.categoryService.update(id, dto);
      res.json(item);
    } catch {
      res.status(404).json({ message: 'Category not found' });
    }
  }

  private async delete(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params['id']);
      await this.categoryService.delete(id);
      res.status(204).send();
    } catch {
      res.status(404).json({ message: 'Category not found' });
    }
  }
}
