# Используем официальный образ Node.js
FROM node:18-alpine

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем файлы зависимостей
COPY package*.json ./
COPY tsconfig.json ./

# Устанавливаем все зависимости (включая dev для сборки)
RUN npm install

# Копируем исходный код
COPY src/ ./src/

# Собираем проект
RUN npm run build

# Создаем директорию для данных
RUN mkdir -p /app/data

# Открываем порт для вебхука
EXPOSE 3000

# Запускаем приложение
CMD ["npm", "start"]

