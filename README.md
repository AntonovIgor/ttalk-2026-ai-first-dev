# TTalk — AI-First Development Demo

Монорепозиторий на **Turborepo**, демонстрирующий подход **AI-first разработки**:
генерация полных fullstack-модулей через Claude Code Skills и Agents.

---

## Стек

| Слой | Технология |
|------|-----------|
| Монорепо | Turborepo |
| Backend | Express.js + Inversify (DI) + MikroORM 5.9 + SQLite |
| Frontend | React 18 + shadcn/ui + Radix UI |
| Язык | TypeScript 5 (strict), ESM |
| Тесты | Vitest + supertest (e2e) |
| Node.js | 22 |

---

## Структура проекта

```
ttalk-ai-first/
├── apps/
│   ├── backend/                    # REST API
│   │   ├── src/
│   │   │   ├── modules/            # Функциональные модули
│   │   │   │   └── users/
│   │   │   │       ├── user.entity.ts
│   │   │   │       ├── user.repository.ts
│   │   │   │       ├── user.service.ts
│   │   │   │       ├── user.controller.ts
│   │   │   │       ├── user.module.ts
│   │   │   │       └── dto/
│   │   │   ├── shared/
│   │   │   │   ├── interfaces/     # IRepository, IController
│   │   │   │   └── container.ts    # Inversify IoC-контейнер
│   │   │   ├── database/
│   │   │   │   └── mikro-orm.config.ts
│   │   │   ├── app.ts              # Express setup
│   │   │   └── main.ts             # Точка входа
│   │   └── test/
│   │       └── users/
│   │           └── users.e2e.test.ts
│   │
│   └── frontend/                   # React SPA
│       └── src/
│           ├── pages/              # Роутинг
│           ├── features/           # Фичи (UI + логика)
│           │   └── users/
│           │       ├── api/        # HTTP-клиент модуля
│           │       ├── model/      # Хуки состояния
│           │       └── ui/         # React-компоненты
│           ├── entities/           # Доменные типы
│           └── shared/
│               ├── api/            # Базовый HTTP-клиент
│               └── ui/             # shadcn/ui компоненты
│
├── packages/
│   └── typescript-config/          # Общий tsconfig
│
├── .claude/
│   ├── skills/                     # Claude Code Skills
│   │   ├── gen-module/             # Генерация backend-модуля
│   │   └── gen-feature/            # Генерация fullstack-модуля
│   └── agents/                     # Claude Code Agents
│       ├── code-reviewer.md
│       ├── feature-builder.md
│       └── feature-orchestrator.md
│
├── CLAUDE.md                       # Архитектурные соглашения для AI
├── turbo.json
└── package.json
```

---

## Быстрый старт

```bash
# Установка зависимостей
npm install

# Запуск в режиме разработки (backend + frontend)
npm run dev

# Сборка
npm run build

# Все тесты
npm run test

# Только e2e
npm run test:e2e
```

Backend запускается на `http://localhost:3000`, frontend — на `http://localhost:5173`.

---

## AI-First: Skills

Skills — это команды Claude Code, которые генерируют код по архитектурным соглашениям проекта.
Вызываются через `/` в чате Claude Code.

### `/gen-module` — Backend-модуль

Генерирует полный CRUD-модуль для бэкенда по чистой архитектуре.

**Что создаётся (~8 файлов):**
- `*.entity.ts` — MikroORM entity
- `*.repository.ts` — репозиторий (`IRepository<T>`)
- `*.service.ts` — бизнес-логика
- `*.controller.ts` — REST-контроллер
- `*.module.ts` — Inversify bindings
- `dto/create-*.dto.ts` и `dto/update-*.dto.ts` — валидация
- `test/*/*.e2e.test.ts` — e2e-тесты на реальной БД

**Синтаксис:**
```
/gen-module <EntityName> [field:type ...]
```

**Примеры:**
```
# Минимальный вызов — поля предложит сам
/gen-module Category

# С явными полями
/gen-module Product name:string price:number inStock:boolean

# С enum и optional полями
/gen-module Order \
  totalAmount:number \
  status:enum(pending,confirmed,shipped,delivered) \
  customerId:string \
  note?:string
```

**Поддерживаемые типы полей:**

| Тип | Entity | DTO-валидация |
|-----|--------|---------------|
| `string` | `@Property()` | `@IsString()` |
| `number` | `@Property()` | `@IsNumber()` |
| `boolean` | `@Property()` | `@IsBoolean()` |
| `date` | `@Property()` | `@IsDate()` |
| `enum(a,b,c)` | `@Enum()` + TypeScript enum | `@IsEnum()` |
| `field?:type` | `nullable: true` | `@IsOptional()` |

---

### `/gen-feature` — Fullstack-модуль

Генерирует полный модуль: **backend + frontend** за один вызов.

**Что создаётся (~15 файлов):**

Backend (то же что `gen-module`) плюс Frontend:
- `entities/<entity>/types.ts` — доменные TypeScript-типы
- `features/<module>/api/<entity>.api.ts` — HTTP-клиент через fetch
- `features/<module>/model/use-<entities>.ts` — React-хуки состояния
- `features/<module>/ui/<Entity>List.tsx` — таблица (shadcn/ui Table)
- `features/<module>/ui/<Entity>Form.tsx` — форма в Dialog
- `features/<module>/ui/<Entity>DeleteDialog.tsx` — AlertDialog подтверждения
- `features/<module>/index.ts` — публичный реэкспорт
- `pages/<Feature>Page.tsx` — страница

**Синтаксис:**
```
/gen-feature <EntityName> [field:type ...]
```

**Примеры:**
```
# С явными полями
/gen-feature Product name:string price:number category:string inStock:boolean

# С enum
/gen-feature Article \
  title:string \
  content:string \
  status:enum(draft,published,archived) \
  authorId:number \
  publishedAt?:date
```

**Цикл верификации:**
После генерации скилл автоматически:
1. Запускает сборку TypeScript (backend + frontend)
2. Запускает e2e-тесты модуля
3. При ошибках — исправляет и повторяет (до 3 итераций)
4. Выводит `git diff --stat` с итоговым списком файлов

---

## Локальные модели с Claude Code

Claude Code поддерживает переменную `ANTHROPIC_BASE_URL` — если она задана, все запросы
идут на указанный адрес вместо `api.anthropic.com`. Это позволяет направить Claude Code
через прокси к любой локальной модели.

### Архитектура: Claude Code → LiteLLM → LM Studio

LM Studio говорит на OpenAI-совместимом API, а Claude Code ожидает Anthropic API.
**LiteLLM** — прокси-сервер, который переводит один формат в другой:

```
Claude Code                 Твоя локальная сеть
(ноутбук)                   ┌─────────────────────────────────┐
    │                       │                                 │
    │  Anthropic API format │   LiteLLM       LM Studio       │
    └──────────────────────►│   :4000    ──►  :1234           │
    ◄──────────────────────┤│   (прокси)      (модель)        │
                            └─────────────────────────────────┘
```

> **Важно:** Используй LiteLLM версии **не ниже 1.82.9**.
> Версии 1.82.7 и 1.82.8 содержали вредоносный код для кражи ключей.
> Если они были установлены — смени все API-ключи на затронутых машинах.

### Шаг 1 — Установить и настроить LiteLLM

```bash
pip install "litellm[proxy]>=1.82.9"
```

Создай файл `litellm-config.yaml` в корне проекта (уже в `.gitignore`):

```yaml
# litellm-config.yaml
model_list:
  # Маппинг имён моделей Claude → локальная модель в LM Studio
  - model_name: claude-haiku-4-5-20251001
    litellm_params:
      model: openai/local-model        # "local-model" — имя в LM Studio
      api_base: http://192.168.1.100:1234/v1
      api_key: fake-key                # LM Studio не требует ключ

  - model_name: claude-sonnet-4-6
    litellm_params:
      model: openai/local-model
      api_base: http://192.168.1.100:1234/v1
      api_key: fake-key

litellm_settings:
  drop_params: true     # Игнорировать параметры, которые LM Studio не поддерживает
  request_timeout: 120
```

Запустить прокси:

```bash
litellm --config litellm-config.yaml --port 4000
```

### Шаг 2 — Настроить Claude Code

```bash
# Перенаправить Claude Code на LiteLLM
export ANTHROPIC_BASE_URL=http://localhost:4000
export ANTHROPIC_API_KEY=fake-key   # Любое непустое значение

# Запустить Claude Code — теперь он работает через LM Studio
claude
```

Или прописать постоянно в `~/.claude/settings.json`:

```json
{
  "env": {
    "ANTHROPIC_BASE_URL": "http://localhost:4000",
    "ANTHROPIC_API_KEY": "fake-key"
  }
}
```

Проверить что конфигурация применилась: введи `/status` в Claude Code.

### Шаг 3 — Настроить LM Studio

1. Открыть LM Studio → вкладка **Local Server** (`<->`)
2. Загрузить модель. Для code review рекомендуются:
   - `qwen2.5-coder-7b-instruct` — лучший выбор для TypeScript
   - `deepseek-coder-v2-lite-instruct` — хорошо понимает архитектуру
3. В **Server Options** → выбрать `0.0.0.0` (не только `localhost`), иначе доступен только с той же машины
4. Нажать **Start Server**
5. Имя загруженной модели скопировать в `litellm-config.yaml` → поле `model: openai/<имя>`

### Ограничения локальных моделей

| Возможность | Claude (облако) | Локальная модель |
|-------------|----------------|-----------------|
| Работа инструментов (tool use) | Полная | Зависит от модели |
| Качество кода | Высокое | Среднее–высокое |
| Контекстное окно | 200K токенов | 8K–32K токенов |
| Скорость | Быстро | Зависит от железа |
| Skills (`/gen-feature`) | Работают | Могут давать сбои |
| Конфиденциальность | Данные в облаке | Данные не покидают сеть |

> **Рекомендация для докладов:** локальная модель хорошо показывает себя для ревью кода.
> Для генерации (`/gen-feature`, Ralph Loop) лучше оставить облачный Claude —
> там важна надёжность tool use.

### Два подхода к локальным моделям — сравнение

| | `ANTHROPIC_BASE_URL` + LiteLLM | `@local-code-reviewer` агент |
|--|-------------------------------|------------------------------|
| Что делает | Весь Claude Code работает через локальную модель | Только ревью кода идёт на локальную модель |
| Skills и агенты | Используют локальную модель | Claude оркестрирует, локальная модель анализирует |
| Настройка | LiteLLM + YAML конфиг | Только env переменные |
| Риск | Tool use может не работать | Надёжно, Claude управляет |
| Когда использовать | Полная работа офлайн / без отправки кода | Гибридный сценарий на докладе |

---

## Локальные модели: LM Studio

Субагент `@local-code-reviewer` отправляет код на ревью в **локальную LLM через LM Studio**
вместо облачных моделей. Код не покидает локальную сеть.

### Архитектура

```
Claude Code                    Локальная сеть
(твой ноутбук)                (отдельный компьютер)
      │                               │
      │   @local-code-reviewer        │
      │   ┌─────────────────────┐     │
      │   │ model: haiku        │     │
      │   │ (оркестратор)       │     │
      │   │  1. git diff        │     │
      │   │  2. curl POST ──────┼─────┼──→ LM Studio :1234
      │   │  3. форматирование  │     │        │
      │   │  4. вывод ответа  ←─┼─────┼────────┘
      │   └─────────────────────┘     │
      │                               │
```

Haiku (дешёвая модель) оркестрирует, локальная модель делает сам анализ кода.

### Настройка LM Studio

**На компьютере с LM Studio:**

1. Открыть LM Studio → вкладка **Local Server** (иконка `<->`)
2. Загрузить модель для code review — рекомендуется одна из:
   - `qwen2.5-coder-7b-instruct` — лучший выбор для кода
   - `deepseek-coder-v2-lite-instruct` — хороший анализ
   - `codellama-13b-instruct` — классика
3. Нажать **Start Server**
4. Убедиться что сервер слушает на `0.0.0.0` (не только `localhost`) — настройка в Server Options
5. Проверить IP компьютера: `ipconfig` (Windows) / `ifconfig` (Mac/Linux)

**Проверка доступности с твоей машины:**
```bash
curl http://<IP-компьютера>:1234/v1/models
# Должен вернуть JSON со списком загруженных моделей
```

### Переменные окружения

Задай один раз в терминале (или добавь в `~/.zshrc`):

```bash
export LM_STUDIO_HOST=192.168.1.100   # IP компьютера с LM Studio
export LM_STUDIO_PORT=1234            # порт по умолчанию
export LM_STUDIO_MODEL=qwen2.5-coder-7b-instruct  # имя загруженной модели
```

Или передай на лету:

```bash
LM_STUDIO_HOST=192.168.1.100 LM_STUDIO_MODEL=qwen2.5-coder-7b-instruct \
  claude  # и уже внутри: @local-code-reviewer
```

### Использование

```bash
# Запусти после внесения изменений в код
@local-code-reviewer
```

Агент:
1. Проверит доступность LM Studio
2. Возьмёт `git diff HEAD`
3. Отправит diff в локальную модель
4. Вернёт структурированное ревью

### Прямой вызов скрипта

```bash
# Ревью всех незакоммиченных изменений
git diff HEAD | bash scripts/lm-studio-review.sh

# Ревью конкретного файла
git diff HEAD -- apps/backend/src/modules/tasks/task.controller.ts \
  | bash scripts/lm-studio-review.sh

# Ревью последнего коммита
git show | bash scripts/lm-studio-review.sh
```

### Демо на конференции

Показывает гибридную AI-архитектуру: облачная модель оркестрирует, локальная — анализирует.

```bash
# Шаг 1: внести изменение в код (например, добавить any)
echo "const x: any = 1;" >> apps/backend/src/app.ts

# Шаг 2: запросить ревью у локальной модели
@local-code-reviewer

# Локальная модель найдёт нарушение и вернёт:
# [CRITICAL] app.ts:N — usage of 'any' violates strict TypeScript rules
# VERDICT: REQUEST_CHANGES

# Шаг 3: откатить изменение
git checkout -- apps/backend/src/app.ts
```

---

## AI-First: Agents

Агенты — специализированные Claude Code инстансы с конкретной ролью.
Вызываются через `@` в чате или из панели агентов.

### `@code-reviewer` — Ревью кода

Проводит code review по принципам SOLID и чистой архитектуры.

**Когда использовать:** после написания или изменения кода, перед коммитом.

**Что проверяет:**
- Читаемость и именование
- Соблюдение архитектурных слоёв (нет прямых зависимостей controller → repository)
- Отсутствие `any` в TypeScript
- Валидация входных данных
- Покрытие тестами
- Секреты и API-ключи в коде

**Использование:**
```
@code-reviewer
```
Агент сам сделает `git diff` и проревьюирует изменения.

---

### `@feature-builder` — Исполнитель одного модуля

Запускает `/gen-feature` для одного модуля и возвращает структурированный отчёт.
Используется напрямую или вызывается оркестратором.

**Когда использовать:** когда нужно создать один модуль с явным контролем через агент (с логированием шагов).

**Использование:**
```
@feature-builder Product name:string price:number status:enum(draft,active)
```

**Отличие от `/gen-feature`:**
`/gen-feature` — прямой вызов скилла в текущем контексте.
`@feature-builder` — изолированный агент, возвращает структурированный отчёт, который может обработать оркестратор.

---

### `@feature-orchestrator` — Архитектор платформы

Принимает описание продукта, декомпозирует на модули и запускает `@feature-builder` агентов **параллельно**. После завершения добавляет связи между модулями.

**Когда использовать:** создание 2–6 взаимосвязанных модулей за один запрос.

**Использование:**
```
@feature-orchestrator
Создай платформу управления задачами:
- Пользователи (имя, email, роль)
- Проекты (название, описание, дедлайн)
- Задачи (заголовок, статус, приоритет, исполнитель, проект)
- Комментарии к задачам
```

**Что делает оркестратор:**
1. Читает текущее состояние проекта (`collect-context.sh`)
2. Декомпозирует запрос → выводит план модулей с полями
3. Запускает `@feature-builder` для каждого модуля **параллельно**
4. Ждёт отчёты от всех агентов
5. Добавляет связи между модулями (`@ManyToOne` / `@OneToMany`)
6. Финальная верификация сборки и тестов
7. Итоговый отчёт

---

## Пример полного сценария

### Сценарий: создание e-commerce платформы с нуля

**Шаг 1.** Запрос к оркестратору:
```
@feature-orchestrator
Нужна e-commerce платформа:
- Категории товаров (название, описание)
- Товары (название, цена, остаток, статус, категория)
- Заказы (сумма, статус, покупатель)
- Отзывы (рейтинг, текст, товар, автор)
```

**Шаг 2.** Оркестратор выводит план:
```
Модули к генерации:
  1. Category — name:string description?:string
  2. Product  — name:string price:number stock:number status:enum(draft,active) categoryId:number
  3. Order    — totalAmount:number status:enum(pending,confirmed,shipped) customerId:string
  4. Review   — rating:number comment?:string productId:number authorId:string

Связи (добавятся после генерации):
  Product.categoryId → Category.id
  Review.productId   → Product.id
```

**Шаг 3.** Параллельная генерация — все 4 агента работают одновременно:
```
⠸ feature-builder: Category    ✓ 8 файлов, 7 тестов
⠸ feature-builder: Product     ✓ 9 файлов, 7 тестов
⠸ feature-builder: Order       ✓ 9 файлов, 7 тестов
⠸ feature-builder: Review      ✓ 8 файлов, 7 тестов
```

**Шаг 4.** Итоговый отчёт:
```
✓ Сгенерировано модулей: 4
✓ Backend файлов:  34
✓ Frontend файлов: 28
✓ API маршрутов:   20 (5 на модуль)
✓ Тестов:          28 passed

API:
  GET/POST         /categories, /products, /orders, /reviews
  GET/PUT/DELETE   /categories/:id, /products/:id, /orders/:id, /reviews/:id
```

---

## Автономная разработка: Ralph Loop

**Ralph** — метод автономной разработки: Claude работает в бесконечном цикле без участия человека.
Разработчик не пишет код — он формулирует требования в `specs/` и наблюдает за выполнением.

Основан на методологии [ghuntley/how-to-ralph-wiggum](https://github.com/ghuntley/how-to-ralph-wiggum).

### Как это работает

```
specs/*.md          →   PROMPT_plan.md    →   IMPLEMENTATION_PLAN.md
(требования)            (планировщик)         (список задач)
                                                     ↓
                        PROMPT_build.md   ←   loop.sh (цикл)
                        (строитель)           ↑
                              ↓               │
                        /gen-feature      ────┘
                        verify.sh
                        git commit
```

Каждая итерация:
1. Claude читает `IMPLEMENTATION_PLAN.md` → берёт одну задачу
2. Вызывает `/gen-feature` → генерирует backend + frontend
3. Запускает сборку и тесты (`verify.sh`)
4. Делает коммит → обновляет план
5. Контекст сбрасывается → **следующая итерация**

### Файловая структура

```
├── loop.sh                  # Запускает цикл
├── PROMPT_plan.md           # Инструкция режима планирования
├── PROMPT_build.md          # Инструкция режима сборки
├── AGENTS.md                # Оперативные правила (загружается каждую итерацию)
├── IMPLEMENTATION_PLAN.md   # Список задач — единственный источник истины
└── specs/                   # Требования: один .md файл на фичу
    └── task-tracker.md      # Пример: трекер задач
```

### Запуск

```bash
# Шаг 1: Сформировать план из specs/
./loop.sh plan 1

# Шаг 2: Запустить автономную реализацию
./loop.sh            # бесконечно
./loop.sh 5          # максимум 5 итераций

# Использовать opus для сложных задач
RALPH_MODEL=opus ./loop.sh
```

> **Важно:** `--dangerously-skip-permissions` внутри `loop.sh` даёт Claude право
> писать файлы и выполнять команды без подтверждения. Запускай в изолированной среде
> (Docker, отдельная VM), не на машине с продовыми ключами.

---

## Демо: Task Tracker

Живой пример применения Ralph Loop — создание трекера задач с нуля.

### Что происходит

Требования описаны в `specs/task-tracker.md`. Ralph самостоятельно:
1. Создаёт backend-модуль (`Task` entity, repository, service, controller, DTOs)
2. Создаёт frontend-фичу (таблица, форма, диалог удаления)
3. Запускает 7 e2e-тестов
4. Делает коммит

### Запуск демо

```bash
# Терминал 1: запустить планирование (разовое)
./loop.sh plan 1

# Посмотреть что запланировано
cat IMPLEMENTATION_PLAN.md

# Терминал 1: запустить реализацию
./loop.sh 3
```

### Проверка результата (Acceptance Criteria)

После завершения цикла запустить `npm run dev` и проверить API:

**AC-01 — Создать задачу:**
```bash
curl -s -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Подготовить доклад","priority":"high","status":"todo"}' | jq .
# → 201 Created, объект задачи с id
```

**AC-02 — Список задач:**
```bash
curl -s http://localhost:3000/tasks | jq .
# → 200 OK, массив задач
```

**AC-03 — Сменить статус:**
```bash
curl -s -X PUT http://localhost:3000/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"in_progress"}' | jq .status
# → "in_progress"
```

**AC-04 — Валидация:**
```bash
curl -s -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"priority":"low"}' -w "\nHTTP %{http_code}"
# → HTTP 400
```

**AC-05 — Не найдено:**
```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/tasks/9999
# → 404
```

**AC-06 — Удалить:**
```bash
curl -s -X DELETE http://localhost:3000/tasks/1 -w "%{http_code}"
# → 204
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/tasks/1
# → 404
```

**AC-07 — Тесты:**
```bash
npm run test --workspace=apps/backend
# → 7 passed
```

### Добавить свою фичу

Создай файл `specs/my-feature.md` с описанием требований и acceptance criteria,
затем запусти план заново:

```bash
./loop.sh plan 1 && ./loop.sh
```

---

## Архитектурные соглашения

Все правила, которым следуют скиллы и агенты, описаны в [CLAUDE.md](./CLAUDE.md).

Ключевые принципы:

- **Dependency Rule**: `Controller → Service → Repository → Entity` — обратных зависимостей нет
- **DI через Inversify**: каждый класс `@injectable()`, зависимости через `@inject(TYPES.Xxx)`
- **`any` запрещён**: используй `unknown` или конкретные типы
- **ESM-импорты**: все с расширением `.js` (`import { User } from './user.entity.js'`)
- **Один модуль — одна директория**: весь код в `src/modules/<name>/`
- **Frontend**: типы из `entities/`, логика в `features/model/`, UI в `features/ui/`
