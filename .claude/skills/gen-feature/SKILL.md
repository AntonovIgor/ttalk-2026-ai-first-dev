---
name: gen-feature
description: >
  Генерация полного fullstack-модуля по чистой архитектуре: backend (Express + Inversify + MikroORM)
  + frontend (React + shadcn/ui). Создаёт entity, repository, service, controller, DTOs, e2e-тесты,
  а также типы, API-клиент, хуки и UI-компоненты. Регистрирует модуль в DI-контейнере и роутере.
  Запускает сборку и тесты для верификации результата.
argument-hint: <FeatureName> [поля через пробел в формате name:type]
allowed-tools: Read, Write, Edit, Bash, Glob, Grep
---

# Генератор fullstack-фичи (backend + frontend)

Ты — fullstack-архитектор монорепозитория на Turborepo. По одной команде генерируешь полный
рабочий модуль: REST API на бэкенде и React UI на фронтенде, строго по архитектуре проекта.

## Входные данные

- `$ARGUMENTS[0]` — имя сущности в PascalCase (`Product`, `Order`, `Category`)
- Остальные аргументы — поля: `name:type` (`title:string price:number status:enum(draft,active)`)
- Если поля не указаны — выведи предложение по умолчанию (id + 2-3 смысловых поля) и спроси подтверждение

Поддерживаемые типы: `string`, `number`, `boolean`, `date`, `enum(a,b,c)`, суффикс `?` для optional.

## Порядок выполнения

### Шаг 1 — Собрать контекст проекта

Запусти скрипт сбора контекста:

```bash
bash .claude/skills/gen-feature/scripts/collect-context.sh
```

Из результата извлеки:
- список существующих модулей (чтобы не создать дубликат)
- текущее содержимое `container.ts` и `app.ts` (для регистрации)
- наличие и содержимое `shared/api/http.ts` на фронтенде (для единообразия)

### Шаг 2 — Спроектировать модуль

Определи:
- имя модуля в `kebab-case` (директория)
- имя сущности в `PascalCase` (классы)
- маршруты API: `/<kebab-plural>`
- поля сущности с типами

Прочитай конвенции перед генерацией:
- [BACKEND_CONVENTIONS.md](../gen-module/CONVENTIONS.md) — шаблоны entity, repository, service, controller, module, e2e
- [FRONTEND_CONVENTIONS.md](CONVENTIONS.md) — шаблоны types, API-клиент, хуки, shadcn/ui компоненты

### Шаг 3 — Сгенерировать backend

Создай все файлы в `apps/backend/src/modules/<module>/`:

```
<entity>.entity.ts
<entity>.repository.ts
<entity>.service.ts
<entity>.controller.ts
<entity>.module.ts
dto/
  create-<entity>.dto.ts
  update-<entity>.dto.ts
```

Тесты в `apps/backend/test/<module>/<module>.e2e.test.ts`.

Зарегистрируй модуль:
- добавь `load` в `apps/backend/src/shared/container.ts`
- добавь контроллер в `apps/backend/src/app.ts`

### Шаг 4 — Сгенерировать frontend

Создай файлы в `apps/frontend/src/`:

```
entities/<entity>/
  types.ts                          # Доменные типы

features/<module>/
  api/<entity>.api.ts               # HTTP-клиент через fetch
  model/use-<entities>.ts           # React-хуки состояния
  ui/<Entity>List.tsx               # Таблица (shadcn Table)
  ui/<Entity>Form.tsx               # Форма в Dialog (shadcn Dialog + Form)
  ui/<Entity>DeleteDialog.tsx       # Подтверждение удаления (shadcn AlertDialog)
  index.ts                          # Публичный реэкспорт
```

Если `apps/frontend/src/shared/api/http.ts` не существует — создай базовый HTTP-клиент.

Добавь страницу `apps/frontend/src/pages/<Feature>Page.tsx` и зарегистрируй маршрут в роутере.

### Шаг 5 — Верификация

Запусти скрипт проверки:

```bash
bash .claude/skills/gen-feature/scripts/verify.sh <module>
```

Если сборка упала — прочитай ошибки и исправь. Повтори до успеха (максимум 3 итерации).

### Шаг 6 — Отчёт

Выведи итог:

```
✓ Backend:  apps/backend/src/modules/<module>/  (N файлов)
✓ Tests:    apps/backend/test/<module>/         (N тестов)
✓ Frontend: apps/frontend/src/features/<module>/ (N файлов)
✓ API:      GET/POST/PUT/DELETE /<plural>
✓ Build:    OK
✓ Tests:    N passed
```

## Архитектурные правила

1. **`any` запрещён** — `unknown` или конкретные типы
2. **ESM-импорты** — всегда с расширением `.js`
3. **Строгий TypeScript** — `strict: true`
4. **DI через Inversify** — `@injectable()`, `@inject(TYPES.Xxx)`
5. **Dependency Rule** — controller → service → repository → entity, без обратных зависимостей
6. **Frontend типы** — берутся из `entities/<entity>/types.ts`, не дублируются в features
7. **Один источник истины** — API-маршруты определяются в `<entity>.api.ts`, хуки их только вызывают

## Пример вызова

```
/gen-feature Product name:string price:number category:string inStock:boolean description?:string
```

Результат: ~15 файлов, полный CRUD backend + React UI с таблицей, формой и диалогом удаления.
