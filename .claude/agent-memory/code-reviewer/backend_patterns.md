---
name: Recurring Backend Issues
description: Повторяющиеся проблемы и паттерны в backend-коде проекта ttalk
type: project
---

## Найденные проблемы (ревью 2026-03-31)

### Критические

1. **e2e-тест несовместим с сигнатурой buildContainer/createApp** — тест вызывает `buildContainer()` без аргументов и `createApp(container)` без `orm`, тогда как реальные функции требуют `(em: EntityManager)` и `(container, orm)`. Тесты не запустятся.

2. **e2e-тест использует glob для entities** — `entities: ['src/modules/**/*.entity.ts']` вместо прямого импорта класса `UserEntity`. TsMorphMetadataProvider при этом не указан, что может приводить к проблемам в CI.

3. **Нет afterEach/clearSchema между тестами** — состояние БД не сбрасывается между тест-кейсами. Тесты зависят от конкретного порядка выполнения (`createdId` заполняется только в первом `it`).

### Средние

4. **UserController инжектирует конкретный класс UserService**, а не интерфейс `IService<User>`. Нарушение DIP: контроллер зависит от реализации, а не от абстракции.

5. **user.module.ts биндит по конкретным классам**, а не по интерфейсам для UserService (`bind<UserService>` вместо `bind<IUserService>`).

6. **Catch-блоки в контроллере "глотают" все ошибки** — `update` и `delete` перехватывают любой Error и отвечают 404, хотя там могут быть 500-ошибки (DB failure, сетевые проблемы).

7. **`data as UserEntity` в UserRepository.create** — принудительный каст `Partial<UserEntity>` в `UserEntity`. Если в `data` нет обязательных полей, это runtime-ошибка.

8. **`temp/UserEntity.ts.json` закоммичен** — артефакт TsMorphMetadataProvider попал в репозиторий. Должен быть в .gitignore.

### Незначительные

9. **`id` в UserEntity без `@PrimaryKey({ autoIncrement: true })`** — по умолчанию MikroORM SQLite авто-инкрементирует, но явное указание улучшает читаемость.

10. **`createUser` в UsersPage оборачивает payload вручную** — `payload.name ?? ''` вместо разделения типов CreatePayload и UpdatePayload на уровне формы.

**Why:** Критические проблемы сделают невозможным прохождение e2e-тестов; средние нарушают архитектурные принципы из CLAUDE.md.

**How to apply:** При следующем ревью проверять тесты на совместимость с реальными сигнатурами функций в первую очередь.
