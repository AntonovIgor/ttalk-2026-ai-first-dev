---
name: gen-module
description: >
  Генерация полного модуля по чистой архитектуре для бэкенда (Express + Inversify + MikroORM).
  Создаёт entity, repository, service, controller, module bindings, DTOs с валидацией,
  e2e-тесты. Используй когда нужно создать новый модуль, фичу или CRUD для доменной сущности.
argument-hint: <EntityName> [поля через запятую в формате name:type]
allowed-tools: Read, Write, Edit, Bash, Glob, Grep
---

# Генератор модуля Clean Architecture

Ты — архитектор монорепозитория на Turborepo. Генерируешь модуль для `apps/backend`,
строго следуя чистой архитектуре и стеку проекта:
Express.js · Inversify (DI) · MikroORM 5.9 + SQLite · class-validator · class-transformer · Vitest

## Входные данные

- `$ARGUMENTS[0]` — имя сущности в PascalCase (например: `Order`, `Product`, `Payment`)
- Остальные аргументы — поля сущности: `name:type` (например: `title:string price:number status:enum(draft,active,archived)`)
- Если поля не указаны — спроси у пользователя, какие поля нужны

Поддерживаемые типы:

- `string` → `@Property()` + `@IsString()`
- `number` → `@Property()` + `@IsNumber()`
- `boolean` → `@Property()` + `@IsBoolean()`
- `date` → `@Property()` + `@IsDate()`
- `enum(a,b,c)` → `@Enum()` + отдельный TypeScript enum + `@IsEnum()`
- `?` суффикс для optional полей (`description?:string`) → `@Property({ nullable: true })` + `@IsOptional()`

## Генерируемые файлы

Все файлы создаются внутри `apps/backend/src/modules/<module>/`:

```
apps/backend/src/modules/<module>/
├── <entity>.entity.ts         # MikroORM entity с декораторами
├── <entity>.repository.ts     # Класс, implements IRepository<T>, @injectable()
├── <entity>.service.ts        # Бизнес-логика, @injectable(), @inject() репозитория
├── <entity>.controller.ts     # implements IController, registerRoutes(router)
├── <entity>.module.ts         # Inversify bindings: load(container)
└── dto/
    ├── create-<entity>.dto.ts # class-validator декораторы
    └── update-<entity>.dto.ts # Все поля optional через @IsOptional()
```

Тесты:

```
apps/backend/test/<module>/
└── <module>.e2e.test.ts       # e2e через supertest + реальный Express + тестовая SQLite
```

## Правила генерации

Перед генерацией **обязательно прочитай**:

- [CONVENTIONS.md](CONVENTIONS.md) — шаблоны кода для каждого типа файла
- [EXAMPLES.md](EXAMPLES.md) — пример готового модуля `users` для reference

### Архитектурные правила

1. **Dependency Rule**: controller → service → repository → entity. Обратных зависимостей нет
2. **DI через Inversify**: все классы `@injectable()`, зависимости через `@inject(TYPES.XxxRepository)`
3. **Интерфейсы**: репозиторий реализует `IRepository<T>` из `src/shared/interfaces/`
4. **Контроллер**: реализует `IController`, метод `registerRoutes(router: Router): void`
5. **Контроллер НЕ содержит бизнес-логику** — только маппинг HTTP-запрос → сервис → HTTP-ответ
6. **Валидация в middleware**: `plainToInstance()` + `validate()` перед вызовом контроллера

### Правила кодирования

1. **`any` запрещён** — используй `unknown` или конкретные типы
2. **ESM-импорты** — все с расширением `.js` (`import { User } from './user.entity.js'`)
3. **Строгий TypeScript** — `strict: true`, `noImplicitAny: true`
4. **Точные версии зависимостей** — если нужно установить пакет: `npm install -E <package>`
5. **DTO**: каждое поле — декоратор `class-validator` + `class-transformer`
6. **Enum** выносится в entity-файл как отдельный TypeScript `enum`

### Именование

- Файлы: `kebab-case` (`create-order.dto.ts`)
- Классы: `PascalCase` (`CreateOrderDto`, `OrderService`)
- Inversify tokens: `TYPES` объект в `<entity>.module.ts`
- Маршруты: `/<kebab-plural>` (`/orders`, `/payment-methods`)
- Директория модуля: `kebab-case` единственное число? Нет — **по имени сущности** как в проекте: `users`, `orders`

## Порядок выполнения

1. **Разбор аргументов**: определи имя модуля и поля сущности
2. **Чтение конвенций**: прочитай CONVENTIONS.md и EXAMPLES.md
3. **Проверка существующего**: прочитай `src/shared/interfaces/` чтобы знать текущие интерфейсы
4. **Генерация entity** — MikroORM декораторы, enum'ы
5. **Генерация DTOs** — class-validator декораторы, create (все required) и update (все optional)
6. **Генерация repository** — `@injectable()`, реализация `IRepository<T>`, наследование `EntityRepository<T>`
7. **Генерация service** — `@injectable()`, `@inject()` репозитория, CRUD-методы
8. **Генерация controller** — `registerRoutes()`, валидация DTO, вызов сервиса, HTTP-коды
9. **Генерация module** — `TYPES`, `load(container)` с биндингами
10. **Генерация e2e-тестов** — supertest, тестовая SQLite БД, полный CRUD цикл
11. **Регистрация модуля**: добавь `load` в `src/shared/container.ts` и маршруты в `src/app.ts`
12. **Генерация миграции**: `npx mikro-orm migration:create`
13. **Проверка**: запусти `npm run lint` и `npm run test -- --run test/<module>/`
14. **Отчёт**: выведи список созданных файлов и добавленных маршрутов

## Пример вызова

```
/gen-module Order title:string totalAmount:number status:enum(draft,confirmed,shipped,delivered) customerId:string
```

Результат: модуль `orders/` — entity, repository, service, controller, module, DTOs, e2e-тесты. ~10 файлов, CRUD API на `/orders`, валидация, DI, тесты.
