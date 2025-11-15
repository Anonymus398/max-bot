# Бот для проектной деятельности в мессенджере MAX

Чат-бот для управления проектной деятельностью студентов в мессенджере MAX.

## Возможности

- 📋 Просмотр списка доступных проектов
- ➕ Создание новых проектов
- 📝 Подача заявок на участие в проектах
- ✅ Управление заявками (принятие/отклонение)
- 📋 Управление задачами в проектах
- 👤 Личный кабинет пользователя

## Установка

### Требования

- Node.js >= 18.18.0
- npm, yarn или pnpm
- Docker (опционально)

### Локальная установка

1. Клонируйте репозиторий:
```bash
git clone <repository-url>
cd max-bot
```

2. Установите зависимости:
```bash
npm install
```

3. Создайте файл `.env`:
```env
BOT_TOKEN=your_bot_token_here
DATABASE_PATH=./data/database.json
```

4. Скомпилируйте TypeScript:
```bash
npm run build
```

5. Запустите бота:
```bash
npm start
```

### Docker

1. Соберите образ:
```bash
docker build -t max-bot .
```

2. Запустите контейнер:
```bash
docker run -d \
  --name max-bot \
  -p 3000:3000 \
  --env-file .env \
  -v $(pwd)/data:/app/data \
  max-bot
```

## Команды бота

- `/start` - Главное меню
- `/projects` - Список доступных проектов
- `/project <id>` - Информация о проекте
- `/create_project <название> | <описание> | <навыки> | <макс. участников>` - Создать проект
- `/apply <projectId> [сообщение]` - Подать заявку на проект
- `/applications <projectId>` - Просмотр заявок на проект (только для создателя)
- `/accept <applicationId> <projectId>` - Принять заявку
- `/tasks <projectId>` - Список задач проекта
- `/create_task <projectId> <название> | <описание> | <приоритет>` - Создать задачу
- `/help` - Справка

## Структура проекта

```
max-bot/
├── src/
│   ├── index.ts              # Главный файл бота
│   ├── handlers/             # Обработчики команд
│   │   └── commandHandlers.ts
│   ├── services/             # Бизнес-логика
│   │   ├── database.ts       # Работа с БД
│   │   └── projectService.ts # Сервис проектов
│   └── types/                # TypeScript типы
│       └── index.ts
├── data/                     # Данные (JSON база)
│   └── database.json
├── Dockerfile
├── package.json
├── tsconfig.json
└── README.md
```

## Технологии

- **TypeScript** - типизированный JavaScript
- **@maxhub/max-bot-api** - официальная библиотека MAX Bot API
- **dotenv** - управление переменными окружения
- **Docker** - контейнеризация

## Разработка

```bash
# Режим разработки с автоперезагрузкой
npm run dev

# Компиляция TypeScript
npm run build

# Проверка кода
npm run lint
```

## Лицензия

MIT
