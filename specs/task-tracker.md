# Spec: Task Tracker

Простой трекер задач. Пользователь создаёт задачи, расставляет приоритеты,
меняет статус по мере выполнения.

---

## Сущность Task

| Поле | Тип | Обязательное | Описание |
|------|-----|-------------|----------|
| id | number | — | Автогенерация |
| title | string | да | Название задачи |
| description | string? | нет | Подробное описание |
| priority | enum | да | `low` / `medium` / `high` |
| status | enum | да | `todo` / `in_progress` / `done` |
| createdAt | date | — | Автогенерация |
| updatedAt | date | — | Автогенерация |

---

## REST API

| Метод | Маршрут | Описание |
|-------|---------|----------|
| GET | /tasks | Список всех задач |
| GET | /tasks/:id | Одна задача |
| POST | /tasks | Создать задачу |
| PUT | /tasks/:id | Обновить задачу |
| DELETE | /tasks/:id | Удалить задачу |

---

## Acceptance Criteria

### AC-01: Создание задачи

```bash
curl -s -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Подготовить доклад",
    "priority": "high",
    "status": "todo"
  }' | jq .
```

Ожидаемый ответ `201 Created`:
```json
{
  "id": 1,
  "title": "Подготовить доклад",
  "priority": "high",
  "status": "todo",
  "description": null,
  "createdAt": "...",
  "updatedAt": "..."
}
```

### AC-02: Список задач

```bash
curl -s http://localhost:3000/tasks | jq .
```

Ожидаемый ответ `200 OK`: массив задач.

### AC-03: Обновление статуса

```bash
curl -s -X PUT http://localhost:3000/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status": "in_progress"}' | jq .status
```

Ожидаемый ответ: `"in_progress"`

### AC-04: Валидация — пустой title

```bash
curl -s -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"priority": "low", "status": "todo"}' | jq .
```

Ожидаемый ответ `400 Bad Request` с массивом ошибок валидации.

### AC-05: Несуществующая задача

```bash
curl -s -o /dev/null -w "%{http_code}" \
  http://localhost:3000/tasks/9999
```

Ожидаемый ответ: `404`

### AC-06: Удаление задачи

```bash
curl -s -X DELETE http://localhost:3000/tasks/1 -w "%{http_code}"
```

Ожидаемый ответ: `204`

```bash
# Проверяем что задача удалена
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/tasks/1
```

Ожидаемый ответ: `404`

---

## Frontend

- Страница `/tasks` отображает таблицу задач
- Колонки: ID, Название, Приоритет (Badge), Статус (Badge), Действия
- Кнопка "Создать задачу" открывает форму в Dialog
- Кнопка "Изменить" открывает форму с заполненными полями
- Кнопка "Удалить" открывает AlertDialog с подтверждением
- После любого действия список обновляется автоматически

---

## Тесты

E2e-тесты в `apps/backend/test/tasks/tasks.e2e.test.ts`:

- `POST /tasks` → `201` с корректным телом
- `GET /tasks` → `200` массив
- `GET /tasks/:id` → `200` одна задача
- `GET /tasks/9999` → `404`
- `PUT /tasks/:id` → `200` обновлённая задача
- `POST /tasks` с пустым body → `400`
- `DELETE /tasks/:id` → `204`, затем `GET` → `404`
