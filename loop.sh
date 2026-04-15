#!/usr/bin/env bash
# Ralph Loop — автономный цикл разработки через Claude Code CLI
#
# Использование:
#   ./loop.sh               # Build-режим, бесконечно
#   ./loop.sh 5             # Build-режим, максимум 5 итераций
#   ./loop.sh plan          # Plan-режим, бесконечно
#   ./loop.sh plan 3        # Plan-режим, максимум 3 итерации
#
# Переменные окружения:
#   RALPH_MODEL=opus|sonnet  (по умолчанию: sonnet)

set -euo pipefail

# --- Аргументы ---
ARG1="${1:-}"
ARG2="${2:-}"

if [ "$ARG1" = "plan" ]; then
  MODE="plan"
  MAX_ITER="${ARG2:-}"
elif [[ "$ARG1" =~ ^[0-9]+$ ]]; then
  MODE="build"
  MAX_ITER="$ARG1"
else
  MODE="build"
  MAX_ITER="${ARG2:-}"
fi

PROMPT_FILE="PROMPT_${MODE}.md"
MODEL="${RALPH_MODEL:-sonnet}"

# --- Проверки ---
if [ ! -f "$PROMPT_FILE" ]; then
  echo "Ошибка: файл $PROMPT_FILE не найден"
  exit 1
fi

if ! command -v claude &>/dev/null; then
  echo "Ошибка: claude CLI не установлен"
  echo "Установи: npm install -g @anthropic-ai/claude-code"
  exit 1
fi

# --- Запуск ---
echo "╔══════════════════════════════════════╗"
echo "║         RALPH LOOP — START           ║"
echo "╠══════════════════════════════════════╣"
echo "║  Режим:  $MODE"
echo "║  Модель: $MODEL"
echo "║  Промпт: $PROMPT_FILE"
[ -n "$MAX_ITER" ] && echo "║  Лимит:  $MAX_ITER итераций"
echo "╚══════════════════════════════════════╝"
echo ""

COUNT=0

while :; do
  COUNT=$((COUNT + 1))
  TIMESTAMP=$(date '+%H:%M:%S')

  echo "┌─────────────────────────────────────"
  echo "│ Итерация #$COUNT  [$TIMESTAMP]  mode=$MODE"
  echo "└─────────────────────────────────────"

  claude \
    --model "$MODEL" \
    -p "$(cat "$PROMPT_FILE")" \
    --dangerously-skip-permissions

  echo ""
  echo "✓ Итерация #$COUNT завершена"
  echo ""

  if [ -n "$MAX_ITER" ] && [ "$COUNT" -ge "$MAX_ITER" ]; then
    echo "Достигнут лимит итераций: $MAX_ITER"
    break
  fi
done

echo "Ralph Loop завершён после $COUNT итераций."
