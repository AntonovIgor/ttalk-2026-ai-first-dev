# Spec: Система аутентификации через OAuth2

## Цель
Реализовать OAuth2-аутентификацию через Google и GitHub
для существующего Next.js 15 приложения.

## Контекст
- Приложение: Next.js 15 App Router + Prisma + PostgreSQL
- Текущая авторизация: отсутствует (публичный доступ)
- Стек сессий: iron-session (уже в зависимостях)

## Функциональные требования
1. Пользователь может войти через Google OAuth2
2. Пользователь может войти через GitHub OAuth2
3. После входа создаётся запись в таблице User (если новый)
4. Сессия сохраняется в iron-session (7 дней, httpOnly cookie)
5. Middleware защищает маршруты /dashboard/* и /api/protected/*
6. Выход удаляет сессию и редиректит на /

## Нефункциональные требования
- Время ответа OAuth callback: <500ms
- Токены провайдеров НЕ хранятся в БД (только email + providerId)
- CSRF-защита на всех формах

## Технические ограничения
- НЕ использовать NextAuth.js (слишком тяжёлый для нашего кейса)
- Server Actions для всех мутаций
- Zod-валидация всех входных данных
- Все строки через next-intl (ключи: auth.*)

## Схема данных
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  avatar    String?
  provider  String   // "google" | "github"
  providerId String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

## Структура файлов (ожидаемая)
src/app/auth/login/page.tsx      — страница входа
src/app/auth/callback/[provider]/route.ts — OAuth callback
src/app/auth/logout/route.ts     — выход
src/lib/auth/session.ts          — работа с сессией
src/lib/auth/providers/google.ts — Google OAuth
src/lib/auth/providers/github.ts — GitHub OAuth
src/middleware.ts                 — защита маршрутов
prisma/migrations/               — миграция для User

## Acceptance Criteria (критерии приёмки)
- [ ] GET /auth/login отображает кнопки "Войти через Google/GitHub"
- [ ] Клик по кнопке редиректит на OAuth-провайдера
- [ ] Callback создаёт/обновляет пользователя и устанавливает сессию
- [ ] /dashboard/* недоступен без сессии (редирект на /auth/login)
- [ ] /api/protected/* возвращает 401 без сессии
- [ ] Logout очищает сессию и редиректит на /
- [ ] Все тесты проходят (vitest unit + playwright e2e)

## Чего НЕ делать
- Не добавлять регистрацию по email/password
- Не менять существующие маршруты
- Не ставить новые зависимости кроме oauth4webapi