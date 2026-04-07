# Promo API

REST API для системы промокодов. NestJS · TypeScript · PostgreSQL · Prisma · Docker

## Стек

- **NestJS** + **Fastify** — HTTP-сервер
- **Prisma** — ORM + миграции
- **PostgreSQL** — база данных
- **class-validator** — валидация входных данных
- **Swagger** — документация API
- **Jest** + **ts-jest** — юнит-тесты
- **Docker Compose** — оркестрация

## Запуск через Docker (рекомендуется)

```bash
cp .env.example .env
docker compose up --build
```

Приложение будет доступно на `http://localhost:3000`.  
Swagger-документация: `http://localhost:3000/docs`

## Локальный запуск

### Предварительные условия

- Node.js 20+
- PostgreSQL (локально или в Docker)

### Шаги

```bash
# 1. Зависимости
npm install

# 2. Переменные окружения
cp .env.example .env
# Отредактируй DATABASE_URL в .env

# 3. Миграции и генерация клиента
npx prisma migrate dev --name init

# 4. Запуск в режиме разработки
npm run start:dev
```

## Тесты

```bash
npm test          # запуск
npm run test:cov  # с покрытием
```

## API

| Метод  | Путь                       | Описание                             |
|--------|----------------------------|--------------------------------------|
| POST   | `/promocodes`              | Создать промокод                     |
| GET    | `/promocodes`              | Список всех промокодов               |
| GET    | `/promocodes/:id`          | Промокод по ID (с историей активаций)|
| DELETE | `/promocodes/:id`          | Удалить промокод                     |
| POST   | `/promocodes/:code/activate` | Активировать промокод по email     |

### Создать промокод

```json
POST /promocodes
{
  "code": "SUMMER25",
  "discount": 25,
  "limit": 100,
  "expiresAt": "2026-12-31T23:59:59.000Z"
}
```

### Активировать промокод

```json
POST /promocodes/SUMMER25/activate
{
  "email": "user@example.com"
}
```

### Коды ошибок

| Код | Причина                                              |
|-----|------------------------------------------------------|
| 400 | Невалидные данные (например, expiresAt в прошлом)    |
| 404 | Промокод не найден                                   |
| 409 | Код уже существует / email уже активировал промокод  |
| 422 | Промокод истёк или превышен лимит активаций          |

## Структура проекта

```
src/
├── prisma/           # PrismaService (глобальный модуль)
├── promocodes/
│   ├── dto/          # DTO с валидацией
│   ├── promocodes.controller.ts
│   ├── promocodes.service.ts
│   └── promocodes.module.ts
└── main.ts
prisma/
└── schema.prisma     # Схема БД + миграции
test/
└── promocodes.service.spec.ts
```
