---
name: Recurring Frontend Issues
description: Повторяющиеся проблемы и паттерны в frontend-коде проекта ttalk
type: project
---

## Найденные проблемы (ревью 2026-03-31)

### Средние

1. **Нет обработки ошибок в мутациях useUsers** — `createUser`, `updateUser`, `deleteUser` не обёрнуты в try/catch. При ошибке API исключение прокидывается наверх без обновления `error`-стейта.

2. **Non-null assertion (`!`) в UsersTable** — `editUser!.id` и `deleteUser!.id` в колбэках `onSubmit`/`onConfirm`. Если диалог откроется без установленного значения — runtime crash.

3. **`users-api.ts` использует `.ts`-расширение в импорте** — `import { httpClient } from '@/shared/api/http-client.ts'`. В Vite это работает, но нарушает соглашение (обычно без расширения или `.js`).

4. **`createUser` в UsersPage не обрабатывает ошибку** — `onSubmit` в `UserFormDialog` не возвращает ошибку в UI, форма закроется даже при неудачном запросе.

### Незначительные

5. **`useUsers` — `createUser/updateUser/deleteUser` не завёрнуты в `useCallback`** — при каждом рендере создаются новые ссылки на функции, что может вызывать лишние ре-рендеры дочерних компонентов.

6. **Отсутствует aria-label на кнопках действий** — иконочные кнопки (Pencil, Trash2) не имеют `aria-label`, что ухудшает доступность.

**Why:** Средние проблемы приводят к некорректному UX при сетевых ошибках и потенциальным runtime-крашам.

**How to apply:** При следующем ревью фронтенда проверять обработку ошибок в мутациях и отсутствие non-null assertion в обработчиках событий.
