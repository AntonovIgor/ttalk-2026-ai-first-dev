# CLAUDE.md — Руководство по разработке проекта

## Обзор проекта

Монорепозиторий на **Turborepo** с двумя приложениями:
- `apps/backend` — REST API на Express.js
- `apps/frontend` — SPA на React

---

## Технологический стек

### Общее
- **Node.js**: 22
- **TypeScript**: строгий режим (`strict: true`), использование `any` **запрещено**
- **Модули**: ESM (`"type": "module"` в package.json, `"module": "NodeNext"` в tsconfig)
- **Пакетный менеджер**: npm — все зависимости устанавливаются с точной версией (`npm install -E`)
- **Монорепозиторий**: Turborepo

### Бэкенд (`apps/backend`)
- **Фреймворк**: Express.js
- **Стиль кода**: ООП (классы, интерфейсы, абстракции)
- **DI**: Inversify (декораторы `@injectable`, `@inject`)
- **ORM**: MikroORM 5.9 (драйвер `@mikro-orm/sqlite`)
- **СУБД**: SQLite
- **Валидация**: class-validator + class-transformer (валидация DTO на уровне контроллера)
- **Тесты**: Vitest, e2e-тесты в файлах `*.e2e.test.ts`

### Фронтенд (`apps/frontend`)
- **Фреймворк**: React (SPA, без SSR)
- **UI-компоненты**: Radix UI + shadcn/ui
- **Архитектура**: Чистая архитектура (Clean Architecture)

---

## Архитектура бэкенда

### Принципы
- **SOLID**: каждый класс имеет одну ответственность, зависимости инжектируются через конструктор
- **Чистая архитектура**: бизнес-логика не зависит от фреймворка, ORM и транспорта
- **Слои**: Controller → UseCase/Service → Repository → Entity

### Структура директорий

```
apps/backend/
├── src/
│   ├── modules/              # Функциональные модули
│   │   ├── users/            # Пример модуля
│   │   │   ├── user.entity.ts
│   │   │   ├── user.repository.ts
│   │   │   ├── user.service.ts
│   │   │   ├── user.controller.ts
│   │   │   ├── user.module.ts      # Inversify bindings
│   │   │   └── dto/
│   │   │       ├── create-user.dto.ts
│   │   │       └── update-user.dto.ts
│   ├── shared/
│   │   ├── interfaces/
│   │   │   ├── repository.interface.ts
│   │   │   └── controller.interface.ts
│   │   └── container.ts          # Inversify IoC-контейнер
│   ├── database/
│   │   └── mikro-orm.config.ts
│   ├── app.ts                    # Настройка Express
│   └── main.ts                   # Точка входа
├── test/
│   └── users/
│       └── users.e2e.test.ts
├── package.json
└── tsconfig.json
```

### Правила по слоям

#### Сущности (`*.entity.ts`)
- Класс с декораторами MikroORM (`@Entity`, `@Property`, `@PrimaryKey`)
- Только поля и их маппинг, никакой бизнес-логики

#### Репозитории (`*.repository.ts`)
- Для каждой сущности создаётся отдельный репозиторий
- Репозиторий реализует интерфейс `IRepository<T>`
- Наследуется от `EntityRepository<T>` (MikroORM)
- Помечается `@injectable()`

```typescript
// shared/interfaces/repository.interface.ts
export interface IRepository<T> {
  findById(id: number): Promise<T | null>;
  findAll(): Promise<T[]>;
  create(data: Partial<T>): Promise<T>;
  update(id: number, data: Partial<T>): Promise<T>;
  delete(id: number): Promise<void>;
}
```

#### Сервисы / Use Cases (`*.service.ts`)
- Содержат бизнес-логику
- Зависят только от интерфейсов репозиториев (не от конкретных классов)
- `@injectable()`, зависимости через `@inject(TYPES.UserRepository)`

#### Контроллеры (`*.controller.ts`)
- Реализуют интерфейс `IController`
- Регистрируют маршруты Express через метод `registerRoutes(router: Router): void`
- Не содержат бизнес-логики, только маппинг HTTP → сервис → HTTP

```typescript
// shared/interfaces/controller.interface.ts
export interface IController {
  registerRoutes(router: Router): void;
}
```

#### Модуль (`*.module.ts`)
- Файл с Inversify-биндингами конкретного модуля
- Экспортирует функцию `load(container: Container): void`

---

## Архитектура фронтенда

### Принципы
- Чистая архитектура: UI не зависит напрямую от API-клиента
- Слои: `pages` → `features` → `entities` → `shared`

### Структура директорий

```
apps/frontend/
├── src/
│   ├── pages/            # Страницы (роутинг)
│   ├── features/         # Фичи (например, user-form, user-list)
│   │   └── users/
│   │       ├── api/      # API-клиент для модуля
│   │       ├── ui/       # React-компоненты фичи
│   │       └── model/    # Состояние, хуки
│   ├── entities/         # Доменные типы и базовые компоненты
│   │   └── user/
│   │       └── types.ts
│   └── shared/
│       ├── api/          # Базовый HTTP-клиент
│       ├── ui/           # shadcn/ui компоненты (переиспользуемые)
│       └── lib/          # Утилиты
├── package.json
└── tsconfig.json
```

---

## Тесты

- **Фреймворк**: Vitest
- **e2e-тесты**: файлы `*.e2e.test.ts` в директории `test/`
- e2e-тесты поднимают реальное Express-приложение с in-memory / тестовой SQLite БД
- Юнит-тесты — рядом с тестируемым файлом (`*.test.ts`)
- Использование `any` в тестах также **запрещено**

---

## Правила кодирования

1. **Запрещено использовать `any`** — вместо него использовать `unknown` с явными проверками типов или конкретные типы
2. **Все зависимости инжектируются** через конструктор с помощью Inversify
3. **Интерфейсы перед реализацией** — сначала определяется контракт (интерфейс), потом класс
4. **DTO для входных данных** — входные данные контроллеров оформляются в отдельные DTO-классы с декораторами `class-validator` (`@IsString`, `@IsEmail`, `@IsNotEmpty` и т.д.)
   - Валидация вызывается в middleware через `validate()` из `class-validator` и `plainToInstance()` из `class-transformer`
   - При ошибке валидации контроллер возвращает `400 Bad Request` с массивом ошибок
5. **Один модуль — одна директория** — весь код модуля (entity, repo, service, controller, dto) живёт в `src/modules/<name>/`
6. **ESM-импорты** — все импорты с расширением `.js` (TypeScript компилирует в ESM)
7. **Строгий tsconfig** — `strict: true`, `noImplicitAny: true`, `noUncheckedIndexedAccess: true`

---

## Первая задача: Управление пользователями

### Бэкенд (`src/modules/users/`)
- **Сущность**: `User` (id, name, email, createdAt, updatedAt)
- **Репозиторий**: `UserRepository implements IRepository<User>`
- **Сервис**: `UserService` — CRUD операции
- **Контроллер**: `UserController implements IController`
  - `GET /users` — список пользователей
  - `GET /users/:id` — один пользователь
  - `POST /users` — создание
  - `PUT /users/:id` — редактирование
  - `DELETE /users/:id` — удаление

### Фронтенд (`src/features/users/`)
- Список пользователей с таблицей (Radix UI / shadcn Table)
- Форма создания / редактирования пользователя (shadcn Dialog + Form)
- Подтверждение удаления (shadcn AlertDialog)

---

## Turborepo

### Структура корня

```
/
├── apps/
│   ├── backend/
│   └── frontend/
├── packages/
│   └── typescript-config/   # Общий tsconfig
├── turbo.json
├── package.json             # workspaces
└── CLAUDE.md
```

### Команды

```bash
npm run dev          # Запуск всех приложений в dev-режиме
npm run build        # Сборка всех приложений
npm run test         # Запуск всех тестов
npm run test:e2e     # Запуск только e2e-тестов
npm run lint         # Линтинг всего монорепозитория
```

---

## Версии ключевых зависимостей

| Пакет | Версия |
|-------|--------|
| Node.js | 22 |
| TypeScript | ~5.x |
| Express | ~4.x |
| Inversify | ~6.x |
| MikroORM | ~5.9 |
| @mikro-orm/sqlite | ~5.9 |
| class-validator | ~0.14.x |
| class-transformer | ~0.5.x |
| Vitest | ~2.x |
| React | ~18.x |
| Radix UI | latest |
| shadcn/ui | latest |
| Turborepo | ~2.x |
