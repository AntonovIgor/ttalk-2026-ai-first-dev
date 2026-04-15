#!/usr/bin/env bash
# Отправляет код на ревью в локальную модель через LM Studio API (OpenAI-compatible).
#
# Использование:
#   echo "<diff>" | ./scripts/lm-studio-review.sh
#   ./scripts/lm-studio-review.sh < file.diff
#
# Переменные окружения:
#   LM_STUDIO_HOST  — IP-адрес компьютера с LM Studio (по умолчанию: localhost)
#   LM_STUDIO_PORT  — порт сервера LM Studio     (по умолчанию: 1234)
#   LM_STUDIO_MODEL — имя загруженной модели     (по умолчанию: local-model)

set -euo pipefail

HOST="${LM_STUDIO_HOST:-localhost}"
PORT="${LM_STUDIO_PORT:-1234}"
MODEL="${LM_STUDIO_MODEL:-local-model}"
ENDPOINT="http://${HOST}:${PORT}/v1/chat/completions"

# Читаем diff из stdin
DIFF=$(cat)

if [ -z "$DIFF" ]; then
  echo "Ошибка: передай diff через stdin" >&2
  exit 1
fi

# Системный промпт ревьюера
SYSTEM_PROMPT="You are an expert code reviewer specializing in TypeScript, Node.js, and Clean Architecture.
Review the provided git diff and give structured feedback.

Focus on:
1. SOLID principles violations
2. TypeScript type safety (no 'any', proper types)
3. Clean Architecture layer violations (Controller→Service→Repository→Entity)
4. Missing error handling
5. Security issues

Format your response as:
## Summary
One sentence overall assessment.

## Issues
- [CRITICAL/WARNING/INFO] file:line — description

## Verdict
APPROVE / REQUEST_CHANGES"

# Экранируем строки для JSON
DIFF_ESCAPED=$(printf '%s' "$DIFF" | python3 -c "
import sys, json
print(json.dumps(sys.stdin.read()))
" 2>/dev/null || printf '%s' "$DIFF" | sed 's/\\/\\\\/g; s/"/\\"/g; s/$/\\n/g' | tr -d '\n')

SYSTEM_ESCAPED=$(printf '%s' "$SYSTEM_PROMPT" | python3 -c "
import sys, json
print(json.dumps(sys.stdin.read()))
" 2>/dev/null || printf '%s' "$SYSTEM_PROMPT" | sed 's/\\/\\\\/g; s/"/\\"/g; s/$/\\n/g' | tr -d '\n')

# Отправляем запрос
RESPONSE=$(curl -s \
  --connect-timeout 10 \
  --max-time 120 \
  "${ENDPOINT}" \
  -H "Content-Type: application/json" \
  -d "{
    \"model\": \"${MODEL}\",
    \"messages\": [
      {\"role\": \"system\", \"content\": ${SYSTEM_ESCAPED}},
      {\"role\": \"user\", \"content\": \"Review this diff:\\n\\n${DIFF_ESCAPED}\"}
    ],
    \"temperature\": 0.1,
    \"max_tokens\": 1024
  }")

# Проверяем ошибку соединения
if [ $? -ne 0 ]; then
  echo "Ошибка: не удалось подключиться к LM Studio на ${ENDPOINT}" >&2
  echo "Проверь что LM Studio запущен и доступен с этой машины." >&2
  exit 1
fi

# Извлекаем текст ответа
CONTENT=$(echo "$RESPONSE" | python3 -c "
import sys, json
data = json.load(sys.stdin)
if 'error' in data:
    print('LM Studio error: ' + data['error'].get('message', str(data['error'])), file=sys.stderr)
    sys.exit(1)
print(data['choices'][0]['message']['content'])
" 2>/dev/null || echo "$RESPONSE" | grep -o '"content":"[^"]*"' | head -1 | sed 's/"content":"//;s/"$//')

if [ -z "$CONTENT" ]; then
  echo "Ошибка: не удалось разобрать ответ от LM Studio" >&2
  echo "Сырой ответ: $RESPONSE" >&2
  exit 1
fi

echo "$CONTENT"
