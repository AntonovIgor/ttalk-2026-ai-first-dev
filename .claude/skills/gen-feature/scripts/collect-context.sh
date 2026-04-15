#!/usr/bin/env bash
# Собирает контекст проекта перед генерацией fullstack-фичи.
# Выводит состояние существующих модулей и ключевых файлов конфигурации.
# Claude использует этот вывод чтобы:
#   - не создать дубликат существующего модуля
#   - корректно зарегистрировать новый модуль в container.ts и app.ts
#   - сделать frontend API-клиент единообразным с существующим

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"

echo "=== [1/5] Существующие backend-модули ==="
MODULES_DIR="$ROOT/apps/backend/src/modules"
if [ -d "$MODULES_DIR" ]; then
  ls "$MODULES_DIR"
else
  echo "(директория не существует)"
fi

echo ""
echo "=== [2/5] Существующие frontend-фичи ==="
FEATURES_DIR="$ROOT/apps/frontend/src/features"
if [ -d "$FEATURES_DIR" ]; then
  ls "$FEATURES_DIR"
else
  echo "(директория не существует)"
fi

echo ""
echo "=== [3/5] apps/backend/src/shared/container.ts ==="
CONTAINER="$ROOT/apps/backend/src/shared/container.ts"
if [ -f "$CONTAINER" ]; then
  cat "$CONTAINER"
else
  echo "(файл не найден — будет создан при первой генерации)"
fi

echo ""
echo "=== [4/5] apps/backend/src/app.ts ==="
APP_TS="$ROOT/apps/backend/src/app.ts"
if [ -f "$APP_TS" ]; then
  cat "$APP_TS"
else
  echo "(файл не найден)"
fi

echo ""
echo "=== [5/5] apps/frontend/src/shared/api/http.ts ==="
HTTP_TS="$ROOT/apps/frontend/src/shared/api/http.ts"
if [ -f "$HTTP_TS" ]; then
  cat "$HTTP_TS"
else
  echo "(файл не найден — нужно создать базовый HTTP-клиент)"
fi
