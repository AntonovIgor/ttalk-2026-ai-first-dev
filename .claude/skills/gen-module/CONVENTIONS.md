# Конвенции и шаблоны кода

Этот документ содержит эталонные шаблоны для каждого типа файла в модуле.
Claude должен следовать этим шаблонам при генерации, адаптируя под конкретную сущность.

---

## 1. Entity (`<entity>.entity.ts`)

```typescript
import { Entity, PrimaryKey, Property, Enum } from '@mikro-orm/core';

// Если есть enum-поля — определяй enum рядом с entity
export enum OrderStatus {
  DRAFT = 'draft',
  CONFIRMED = 'confirmed',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
}

@Entity()
export class Order {
  @PrimaryKey()
  id!: number;

  @Property()
  title!: string;

  @Property()
  totalAmount!: number;

  @Enum(() => OrderStatus)
  status!: OrderStatus;

  @Property()
  customerId!: string;

  // nullable поле
  @Property({ nullable: true })
  description?: string;

  @Property()
  createdAt: Date = new Date();

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date();
}
```

Правила:
- `id` всегда `number`, `@PrimaryKey()`, с `!` (definite assignment)
- `createdAt` и `updatedAt` добавляются всегда, с дефолтными значениями
- Enum определяется как TypeScript `enum` с строковыми значениями
- Nullable поля: `@Property({ nullable: true })` + `?` в типе
- Никакой бизнес-логики в entity — только маппинг полей

---

## 2. DTO (`dto/create-<entity>.dto.ts`, `dto/update-<entity>.dto.ts`)

### Create DTO — все обязательные поля required

```typescript
import { IsString, IsNumber, IsEnum, IsNotEmpty, IsOptional } from 'class-validator';
import { OrderStatus } from '../order.entity.js';

export class CreateOrderDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsNumber()
  totalAmount!: number;

  @IsEnum(OrderStatus)
  status!: OrderStatus;

  @IsString()
  @IsNotEmpty()
  customerId!: string;

  // nullable поля — optional в create DTO
  @IsString()
  @IsOptional()
  description?: string;
}
```

### Update DTO — все поля optional

```typescript
import { IsString, IsNumber, IsEnum, IsOptional } from 'class-validator';
import { OrderStatus } from '../order.entity.js';

export class UpdateOrderDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsNumber()
  @IsOptional()
  totalAmount?: number;

  @IsEnum(OrderStatus)
  @IsOptional()
  status?: OrderStatus;

  @IsString()
  @IsOptional()
  customerId?: string;

  @IsString()
  @IsOptional()
  description?: string;
}
```

Правила:
- Импорты entity-типов (enum) с расширением `.js`
- `@IsNotEmpty()` на строковых обязательных полях в Create DTO
- В Update DTO каждое поле `@IsOptional()` + `?` в типе
- `id`, `createdAt`, `updatedAt` **не включаются** в DTO

---

## 3. Repository (`<entity>.repository.ts`)

```typescript
import { injectable } from 'inversify';
import { EntityManager } from '@mikro-orm/core';
import { Order } from './order.entity.js';
import type { IRepository } from '../shared/interfaces/repository.interface.js';

@injectable()
export class OrderRepository implements IRepository<Order> {
  constructor(private readonly em: EntityManager) {}

  async findById(id: number): Promise<Order | null> {
    return this.em.findOne(Order, { id });
  }

  async findAll(): Promise<Order[]> {
    return this.em.find(Order, {});
  }

  async create(data: Partial<Order>): Promise<Order> {
    const entity = this.em.create(Order, data);
    await this.em.persistAndFlush(entity);
    return entity;
  }

  async update(id: number, data: Partial<Order>): Promise<Order> {
    const entity = await this.em.findOneOrFail(Order, { id });
    this.em.assign(entity, data);
    await this.em.flush();
    return entity;
  }

  async delete(id: number): Promise<void> {
    const entity = await this.em.findOneOrFail(Order, { id });
    await this.em.removeAndFlush(entity);
  }
}
```

Правила:
- `@injectable()` — обязательно
- Реализует `IRepository<T>`
- `EntityManager` инжектируется через конструктор
- Использует MikroORM API: `find`, `findOne`, `findOneOrFail`, `create`, `assign`, `persistAndFlush`, `removeAndFlush`
- Не содержит бизнес-логики

---

## 4. Service (`<entity>.service.ts`)

```typescript
import { injectable, inject } from 'inversify';
import { Order } from './order.entity.js';
import { OrderRepository } from './order.repository.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderDto } from './dto/update-order.dto.js';
import { TYPES } from './order.module.js';

@injectable()
export class OrderService {
  constructor(
    @inject(TYPES.OrderRepository)
    private readonly orderRepository: OrderRepository,
  ) {}

  async findAll(): Promise<Order[]> {
    return this.orderRepository.findAll();
  }

  async findById(id: number): Promise<Order | null> {
    return this.orderRepository.findById(id);
  }

  async create(dto: CreateOrderDto): Promise<Order> {
    return this.orderRepository.create(dto);
  }

  async update(id: number, dto: UpdateOrderDto): Promise<Order> {
    return this.orderRepository.update(id, dto);
  }

  async delete(id: number): Promise<void> {
    return this.orderRepository.delete(id);
  }
}
```

Правила:
- `@injectable()` на классе
- `@inject(TYPES.XxxRepository)` для DI
- Принимает DTO, делегирует в репозиторий
- Бизнес-логика (валидация правил, вычисления) — здесь
- Не знает про HTTP, Express, Request, Response

---

## 5. Controller (`<entity>.controller.ts`)

```typescript
import { injectable, inject } from 'inversify';
import { Router, Request, Response } from 'express';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import type { IController } from '../shared/interfaces/controller.interface.js';
import { OrderService } from './order.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderDto } from './dto/update-order.dto.js';
import { TYPES } from './order.module.js';

@injectable()
export class OrderController implements IController {
  constructor(
    @inject(TYPES.OrderService)
    private readonly orderService: OrderService,
  ) {}

  registerRoutes(router: Router): void {
    router.get('/orders', this.findAll.bind(this));
    router.get('/orders/:id', this.findById.bind(this));
    router.post('/orders', this.create.bind(this));
    router.put('/orders/:id', this.update.bind(this));
    router.delete('/orders/:id', this.delete.bind(this));
  }

  private async findAll(_req: Request, res: Response): Promise<void> {
    const items = await this.orderService.findAll();
    res.json(items);
  }

  private async findById(req: Request, res: Response): Promise<void> {
    const id = Number(req.params['id']);
    const item = await this.orderService.findById(id);
    if (!item) {
      res.status(404).json({ message: 'Not found' });
      return;
    }
    res.json(item);
  }

  private async create(req: Request, res: Response): Promise<void> {
    const dto = plainToInstance(CreateOrderDto, req.body as Record<string, unknown>);
    const errors = await validate(dto);
    if (errors.length > 0) {
      res.status(400).json({ errors });
      return;
    }
    const item = await this.orderService.create(dto);
    res.status(201).json(item);
  }

  private async update(req: Request, res: Response): Promise<void> {
    const id = Number(req.params['id']);
    const dto = plainToInstance(UpdateOrderDto, req.body as Record<string, unknown>);
    const errors = await validate(dto);
    if (errors.length > 0) {
      res.status(400).json({ errors });
      return;
    }
    const item = await this.orderService.update(id, dto);
    res.json(item);
  }

  private async delete(req: Request, res: Response): Promise<void> {
    const id = Number(req.params['id']);
    await this.orderService.delete(id);
    res.status(204).send();
  }
}
```

Правила:
- `@injectable()`, `@inject()` для сервиса
- Реализует `IController` с `registerRoutes(router)`
- Валидация: `plainToInstance()` + `validate()` прямо в методе контроллера (или в middleware)
- `req.body` кастится как `Record<string, unknown>` — **не `any`**
- HTTP-коды: `201` для create, `204` для delete, `404` если не найдено, `400` при ошибке валидации
- `.bind(this)` при регистрации маршрутов
- Неиспользуемые параметры: `_req` с подчёркиванием

---

## 6. Module (`<entity>.module.ts`)

```typescript
import { Container } from 'inversify';
import { OrderRepository } from './order.repository.js';
import { OrderService } from './order.service.js';
import { OrderController } from './order.controller.js';

export const TYPES = {
  OrderRepository: Symbol.for('OrderRepository'),
  OrderService: Symbol.for('OrderService'),
  OrderController: Symbol.for('OrderController'),
};

export function load(container: Container): void {
  container.bind(TYPES.OrderRepository).to(OrderRepository).inSingletonScope();
  container.bind(TYPES.OrderService).to(OrderService).inSingletonScope();
  container.bind(TYPES.OrderController).to(OrderController).inSingletonScope();
}
```

Правила:
- `TYPES` — объект с `Symbol.for()` для каждого класса
- `load(container)` — единая точка регистрации модуля
- Все биндинги `inSingletonScope()`
- Этот файл импортируется в `src/shared/container.ts`

---

## 7. Регистрация в приложении

### `src/shared/container.ts` — добавить импорт и вызов `load`:

```typescript
import { load as loadOrders } from '../modules/orders/order.module.js';

// внутри функции setupContainer:
loadOrders(container);
```

### `src/app.ts` — добавить маршруты:

```typescript
import { TYPES as ORDER_TYPES } from './modules/orders/order.module.js';
import type { OrderController } from './modules/orders/order.controller.js';

// внутри setupRoutes:
const orderController = container.get<OrderController>(ORDER_TYPES.OrderController);
orderController.registerRoutes(router);
```

---

## 8. E2E-тесты (`test/<module>/<module>.e2e.test.ts`)

```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { MikroORM } from '@mikro-orm/core';
import { app, setupApp } from '../../src/app.js';

describe('Orders API', () => {
  let orm: MikroORM;

  beforeAll(async () => {
    orm = await setupApp({ dbName: ':memory:' });
    await orm.getSchemaGenerator().createSchema();
  });

  afterAll(async () => {
    await orm.close(true);
  });

  it('POST /orders — creates an order', async () => {
    const res = await request(app)
      .post('/orders')
      .send({
        title: 'Test Order',
        totalAmount: 99.99,
        status: 'draft',
        customerId: 'cust-1',
      })
      .expect(201);

    expect(res.body).toMatchObject({
      title: 'Test Order',
      totalAmount: 99.99,
      status: 'draft',
    });
    expect(res.body.id).toBeDefined();
  });

  it('GET /orders — returns list', async () => {
    const res = await request(app).get('/orders').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it('GET /orders/:id — returns single order', async () => {
    const res = await request(app).get('/orders/1').expect(200);
    expect(res.body.title).toBe('Test Order');
  });

  it('GET /orders/:id — 404 for missing', async () => {
    await request(app).get('/orders/9999').expect(404);
  });

  it('PUT /orders/:id — updates order', async () => {
    const res = await request(app)
      .put('/orders/1')
      .send({ title: 'Updated Order' })
      .expect(200);

    expect(res.body.title).toBe('Updated Order');
  });

  it('POST /orders — 400 on invalid body', async () => {
    await request(app)
      .post('/orders')
      .send({ title: '' })
      .expect(400);
  });

  it('DELETE /orders/:id — removes order', async () => {
    await request(app).delete('/orders/1').expect(204);
    await request(app).get('/orders/1').expect(404);
  });
});
```

Правила:
- Файл: `test/<module>/<module>.e2e.test.ts`
- SQLite in-memory (`:memory:`) для изоляции
- `createSchema()` в `beforeAll`, `orm.close()` в `afterAll`
- Полный CRUD цикл: create → list → get → update → validation error → delete → verify deleted
- Типизация: без `any`, `supertest` возвращает типизированный `Response`
