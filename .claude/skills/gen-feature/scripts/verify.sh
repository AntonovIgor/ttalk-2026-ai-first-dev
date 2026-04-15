#!/usr/bin/env bash
# Верифицирует результат генерации: сборка TypeScript + e2e-тесты модуля.
# Claude запускает этот скрипт после генерации и читает вывод для исправления ошибок.
#
# Usage: bash verify.sh <module-name>
# Example: bash verify.sh products

set -euo pipefail

MODULE="${1:-}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$ROOT"

EXIT_CODE=0

echo "=== [1/4] TypeScript: backend ==="
if npm run build --workspace=apps/backend 2>&1; then
  echo "✓ Backend build OK"
else
  echo "✗ Backend build FAILED"
  EXIT_CODE=1
fi

echo ""
echo "=== [2/4] TypeScript: frontend ==="
if npm run build --workspace=apps/frontend 2>&1; then
  echo "✓ Frontend build OK"
else
  echo "✗ Frontend build FAILED"
  EXIT_CODE=1
fi

if [ -n "$MODULE" ]; then
  echo ""
  echo "=== [3/4] E2E-тесты: $MODULE ==="
  TEST_DIR="apps/backend/test/$MODULE"
  if [ -d "$TEST_DIR" ]; then
    if npm run test --workspace=apps/backend -- --run "$TEST_DIR" 2>&1; then
      echo "✓ Tests passed"
    else
      echo "✗ Tests FAILED"
      EXIT_CODE=1
    fi
  else
    echo "(тесты не найдены в $TEST_DIR)"
  fi
else
  echo ""
  echo "=== [3/4] E2E-тесты: пропущены (модуль не указан) ==="
fi

echo ""
echo "=== [4/4] Изменённые файлы ==="
git -C "$ROOT" diff --stat HEAD 2>/dev/null || git -C "$ROOT" status --short

echo ""
if [ $EXIT_CODE -eq 0 ]; then
  echo "✓ Верификация прошла успешно"
else
  echo "✗ Верификация завершилась с ошибками — см. вывод выше"
fi

exit $EXIT_CODE
