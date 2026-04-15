import { inject, injectable } from 'inversify';
import type { Router, Request, Response } from 'express';
import type { IController } from '../../shared/interfaces/controller.interface.js';
import { validateBody } from '../../shared/middleware/validate.middleware.js';
import { TYPES } from '../../shared/types.js';
import { UserService } from './user.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@injectable()
export class UserController implements IController {
  constructor(
    @inject(TYPES.UserService)
    private readonly userService: UserService,
  ) {}

  registerRoutes(router: Router): void {
    router.get('/users', this.getAll.bind(this));
    router.get('/users/:id', this.getById.bind(this));
    router.post('/users', validateBody(CreateUserDto), this.create.bind(this));
    router.put('/users/:id', validateBody(UpdateUserDto), this.update.bind(this));
    router.delete('/users/:id', this.delete.bind(this));
  }

  private async getAll(_req: Request, res: Response): Promise<void> {
    const users = await this.userService.getAll();
    res.json(users);
  }

  private async getById(req: Request, res: Response): Promise<void> {
    const id = Number(req.params['id']);
    const user = await this.userService.getById(id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    res.json(user);
  }

  private async create(req: Request, res: Response): Promise<void> {
    const user = await this.userService.create(req.body as CreateUserDto);
    res.status(201).json(user);
  }

  private async update(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params['id']);
      const user = await this.userService.update(id, req.body as UpdateUserDto);
      res.json(user);
    } catch {
      res.status(404).json({ message: 'User not found' });
    }
  }

  private async delete(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params['id']);
      await this.userService.delete(id);
      res.status(204).send();
    } catch {
      res.status(404).json({ message: 'User not found' });
    }
  }
}
