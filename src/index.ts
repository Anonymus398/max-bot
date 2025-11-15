import * as dotenv from 'dotenv';
import { Bot, Keyboard } from '@maxhub/max-bot-api';
import { DatabaseService } from './services/database';
import { ProjectService } from './services/projectService';
import { CommandHandlers } from './handlers/commandHandlers';

// Загружаем переменные окружения
dotenv.config();

// Проверяем наличие обязательных переменных
if (!process.env.BOT_TOKEN) {
  console.error('❌ Ошибка: BOT_TOKEN должен быть установлен в .env файле');
  process.exit(1);
}

// Инициализируем сервисы
const db = new DatabaseService(process.env.DATABASE_PATH || './data/database.json');
const projectService = new ProjectService(db);
const commandHandlers = new CommandHandlers(projectService, db);

// Создаём экземпляр класса Bot
const bot = new Bot(process.env.BOT_TOKEN);

console.log('🤖 Бот для проектной деятельности запущен!');

// Устанавливаем список команд
bot.api.setMyCommands([
  { name: 'start', description: 'Главное меню' },
  { name: 'projects', description: 'Список доступных проектов' },
  { name: 'create_project', description: 'Создать новый проект' },
  { name: 'apply', description: 'Подать заявку на проект' },
  { name: 'help', description: 'Справка по использованию' },
]);

// Функция для создания inline-клавиатуры главного меню
function getMainMenuKeyboard() {
  return Keyboard.inlineKeyboard([
    [
      Keyboard.button.callback('📋 Список проектов', 'menu_projects'),
      Keyboard.button.callback('👤 Мои проекты', 'menu_my_projects')
    ],
    [
      Keyboard.button.callback('➕ Создать проект', 'menu_create_project'),
      Keyboard.button.callback('📝 Мои заявки', 'menu_my_applications')
    ],
    [
      Keyboard.button.callback('❓ Помощь', 'menu_help')
    ]
  ]);
}

// Функция для создания кнопки "Главное меню"
function getBackToMenuButton() {
  return Keyboard.inlineKeyboard([
    [Keyboard.button.callback('🏠 Главное меню', 'menu_main')]
  ]);
}

// Обработчик команды /start
bot.command('start', (ctx) => {
  const user = ctx.user as any;
  const userId = user?.id || user?.user_id || 'unknown';
  const userName = user?.name || 'Пользователь';

  // Создаем или обновляем пользователя
  db.createOrUpdateUser({
    id: userId,
    name: userName,
    skills: []
  });

  const menuText = commandHandlers.getMainMenu();
  
  return ctx.reply(menuText, {
    attachments: [getMainMenuKeyboard()]
  });
});

// Обработчики callback кнопок
bot.action('menu_projects', (ctx) => {
  const projects = projectService.getActiveProjects();
  return ctx.reply(commandHandlers.formatProjectsList(projects), {
    attachments: [getBackToMenuButton()]
  });
});

bot.action('menu_my_projects', (ctx) => {
  const user = ctx.user as any;
  const userId = user?.id || user?.user_id || 'unknown';
  const userProjects = db.getProjectsByCreator(userId);
  if (userProjects.length === 0) {
    return ctx.reply('📭 У вас пока нет созданных проектов.\n\nИспользуйте /create_project для создания нового проекта.', {
      attachments: [getBackToMenuButton()]
    });
  }
  return ctx.reply(commandHandlers.formatProjectsList(userProjects), {
    attachments: [getBackToMenuButton()]
  });
});

bot.action('menu_create_project', (ctx) => {
  return ctx.reply(
    '📝 *Создание проекта*\n\n' +
    'Используйте команду:\n' +
    '`/create_project Название | Описание | Навыки через запятую | Макс. участников`\n\n' +
    '*Пример:*\n' +
    '`/create_project Веб-приложение | Создание современного веб-приложения | JavaScript, React, Node.js | 3`',
    {
      attachments: [getBackToMenuButton()]
    }
  );
});

bot.action('menu_my_applications', (ctx) => {
  const user = ctx.user as any;
  const userId = user?.id || user?.user_id || 'unknown';
  const applications = db.getApplicationsByUser(userId);
  if (applications.length === 0) {
    return ctx.reply('📭 У вас пока нет отправленных заявок.\n\nИспользуйте /apply <ID проекта> для подачи заявки.', {
      attachments: [getBackToMenuButton()]
    });
  }
  let appsText = '📋 *Ваши заявки:*\n\n';
  applications.forEach((app, index) => {
    const project = db.getProjectById(app.projectId);
    const statusEmoji = app.status === 'pending' ? '⏳' : app.status === 'accepted' ? '✅' : '❌';
    appsText += `${index + 1}. ${statusEmoji} *${project?.title || 'Неизвестный проект'}*\n`;
    appsText += `   Статус: ${app.status === 'pending' ? 'Ожидает рассмотрения' : app.status === 'accepted' ? 'Принята' : 'Отклонена'}\n\n`;
  });
  return ctx.reply(appsText, {
    attachments: [getBackToMenuButton()]
  });
});

bot.action('menu_help', (ctx) => {
  return ctx.reply(commandHandlers.getHelp(), {
    attachments: [getBackToMenuButton()]
  });
});

bot.action('menu_main', (ctx) => {
  const menuText = commandHandlers.getMainMenu();
  return ctx.reply(menuText, {
    attachments: [getMainMenuKeyboard()]
  });
});

// Обработка callback для подачи заявки
bot.action(/apply_(.+)/, (ctx) => {
  const projectId = ctx.match?.[1];
  if (!projectId) {
    return ctx.reply('❌ Ошибка: не удалось определить ID проекта.');
  }
  const user = ctx.user as any;
  const userId = user?.id || user?.user_id || 'unknown';
  const userName = user?.name || 'Пользователь';
  
  try {
    projectService.applyToProject(projectId, userId, userName, 'Заявка через кнопку');
    return ctx.reply('✅ *Заявка отправлена!*\n\nВаша заявка на участие в проекте принята. Создатель проекта рассмотрит её в ближайшее время.', {
      attachments: [getBackToMenuButton()]
    });
  } catch (error: any) {
    return ctx.reply(`❌ Ошибка: ${error.message}`);
  }
});

// Обработчик команды /projects
bot.command('projects', (ctx) => {
  const projects = projectService.getActiveProjects();
  return ctx.reply(commandHandlers.formatProjectsList(projects), {
    attachments: [getBackToMenuButton()]
  });
});

// Обработчик команды /project <id>
bot.command('project', (ctx) => {
  const text = (ctx.message as any)?.body?.text || '';
  const args = text.split(' ').slice(1);
  if (args.length === 0) {
    return ctx.reply('❌ Укажите ID проекта. Пример: /project abc123');
  }

  const projectId = args[0];
  const project = db.getProjectById(projectId);
  if (!project) {
    return ctx.reply('❌ Проект не найден. Проверьте ID проекта.');
  }

  const applications = db.getApplicationsByProject(projectId);
  const keyboard = Keyboard.inlineKeyboard([
    [Keyboard.button.callback('📝 Подать заявку', `apply_${projectId}`)],
    [Keyboard.button.callback('🏠 Главное меню', 'menu_main')]
  ]);
  
  return ctx.reply(commandHandlers.formatProjectDetails(project, applications), {
    attachments: [keyboard]
  });
});

// Обработчик команды /create_project
bot.command('create_project', (ctx) => {
  const text = (ctx.message as any)?.body?.text || '';
  const args = text.split(' ').slice(1);
  if (args.length < 4) {
    return ctx.reply(
      '❌ *Формат команды:*\n\n' +
      '`/create_project <название> | <описание> | <навыки через запятую> | <макс. участников>`\n\n' +
      '*Пример:*\n' +
      '`/create_project Веб-приложение | Создание современного веб-приложения | JavaScript, React, Node.js | 3`'
    );
  }

  const user = ctx.user as any;
  const userId = user?.id || user?.user_id || 'unknown';
  const userName = user?.name || 'Пользователь';

  try {
    const parts = args.join(' ').split('|').map((s: string) => s.trim());
    if (parts.length < 4) {
      return ctx.reply('❌ Неверный формат. Используйте: /create_project <название> | <описание> | <навыки> | <макс. участников>');
    }

    const project = projectService.createProject({
      title: parts[0],
      description: parts[1],
      requiredSkills: parts[2].split(',').map((s: string) => s.trim()),
      maxMembers: parseInt(parts[3], 10),
      tags: [],
      creatorId: userId,
      creatorName: userName
    });

    return ctx.reply(`✅ *Проект создан успешно!*\n\n${commandHandlers.formatProjectDetails(project)}`, {
      attachments: [getBackToMenuButton()]
    });
  } catch (error: any) {
    return ctx.reply(`❌ Ошибка создания проекта: ${error.message}`);
  }
});

// Обработчик команды /apply
bot.command('apply', (ctx) => {
  const text = (ctx.message as any)?.body?.text || '';
  const args = text.split(' ').slice(1);
  if (args.length < 1) {
    return ctx.reply('❌ Укажите ID проекта. Пример: /apply abc123 [ваше сообщение]');
  }

  const user = ctx.user as any;
  const userId = user?.id || user?.user_id || 'unknown';
  const userName = user?.name || 'Пользователь';
  const projectId = args[0];
  const applyMessage = args.slice(1).join(' ') || 'Хочу принять участие в проекте!';

  try {
    projectService.applyToProject(projectId, userId, userName, applyMessage);
    return ctx.reply('✅ *Заявка отправлена!*\n\nВаша заявка на участие в проекте принята. Создатель проекта рассмотрит её в ближайшее время.', {
      attachments: [getBackToMenuButton()]
    });
  } catch (error: any) {
    return ctx.reply(`❌ Ошибка: ${error.message}`);
  }
});

// Обработчик команды /applications
bot.command('applications', (ctx) => {
  const text = (ctx.message as any)?.body?.text || '';
  const args = text.split(' ').slice(1);
  if (args.length === 0) {
    return ctx.reply('❌ Укажите ID проекта. Пример: /applications abc123');
  }

  const user = ctx.user as any;
  const userId = user?.id || user?.user_id || 'unknown';
  const projectId = args[0];
  const project = db.getProjectById(projectId);

  if (!project) {
    return ctx.reply('❌ Проект не найден.');
  }

  if (project.creatorId !== userId) {
    return ctx.reply('❌ Только создатель проекта может просматривать заявки.');
  }

  const applications = db.getApplicationsByProject(projectId);
  return ctx.reply(commandHandlers.formatApplications(applications), {
    attachments: [getBackToMenuButton()]
  });
});

// Обработчик команды /accept
bot.command('accept', (ctx) => {
  const text = (ctx.message as any)?.body?.text || '';
  const args = text.split(' ').slice(1);
  if (args.length < 2) {
    return ctx.reply('❌ Укажите ID заявки и ID проекта. Пример: /accept <applicationId> <projectId>');
  }

  try {
    projectService.acceptApplication(args[0], args[1]);
    return ctx.reply('✅ Заявка принята! Пользователь добавлен в проект.');
  } catch (error: any) {
    return ctx.reply(`❌ Ошибка: ${error.message}`);
  }
});

// Обработчик команды /tasks
bot.command('tasks', (ctx) => {
  const text = (ctx.message as any)?.body?.text || '';
  const args = text.split(' ').slice(1);
  if (args.length === 0) {
    return ctx.reply('❌ Укажите ID проекта. Пример: /tasks abc123');
  }

  const tasks = db.getTasksByProject(args[0]);
  return ctx.reply(commandHandlers.formatTasks(tasks), {
    attachments: [getBackToMenuButton()]
  });
});

// Обработчик команды /create_task
bot.command('create_task', (ctx) => {
  const text = (ctx.message as any)?.body?.text || '';
  const args = text.split(' ').slice(1);
  if (args.length < 3) {
    return ctx.reply('❌ Формат: /create_task <projectId> <название> | <описание> | <приоритет: low/medium/high> [dueDate]');
  }

  const user = ctx.user as any;
  const userId = user?.id || user?.user_id || 'unknown';
  const taskParts = args.slice(1).join(' ').split('|').map((s: string) => s.trim());

  if (taskParts.length < 3) {
    return ctx.reply('❌ Неверный формат. Используйте: /create_task <projectId> <название> | <описание> | <приоритет>');
  }

  try {
    const task = projectService.createTask({
      projectId: args[0],
      title: taskParts[0],
      description: taskParts[1],
      priority: taskParts[2] as 'low' | 'medium' | 'high',
      dueDate: taskParts[3]
    });
    return ctx.reply(`✅ Задача создана!\n\n📋 ${task.title}\n📝 ${task.description}\n⚡ Приоритет: ${task.priority}`, {
      attachments: [getBackToMenuButton()]
    });
  } catch (error: any) {
    return ctx.reply(`❌ Ошибка: ${error.message}`);
  }
});

// Обработчик команды /help
bot.command('help', (ctx) => {
  return ctx.reply(commandHandlers.getHelp(), {
    attachments: [getBackToMenuButton()]
  });
});

// Обработчик выбора из меню (1-5)
bot.hears(/^[1-5]$/, (ctx) => {
  const text = (ctx.message as any)?.body?.text;
  const choice = text?.trim();
  const user = ctx.user as any;
  const userId = user?.id || user?.user_id || 'unknown';

  switch (choice) {
    case '1':
      const projects = projectService.getActiveProjects();
      return ctx.reply(commandHandlers.formatProjectsList(projects), {
        attachments: [getBackToMenuButton()]
      });

    case '2':
      const userProjects = db.getProjectsByCreator(userId);
      if (userProjects.length === 0) {
        return ctx.reply('📭 У вас пока нет созданных проектов.\n\nИспользуйте /create_project для создания нового проекта.', {
          attachments: [getBackToMenuButton()]
        });
      }
      return ctx.reply(commandHandlers.formatProjectsList(userProjects), {
        attachments: [getBackToMenuButton()]
      });

    case '3':
      return ctx.reply(
        '📝 *Создание проекта*\n\n' +
        'Используйте команду:\n' +
        '`/create_project Название | Описание | Навыки через запятую | Макс. участников`\n\n' +
        '*Пример:*\n' +
        '`/create_project Веб-приложение | Создание современного веб-приложения | JavaScript, React, Node.js | 3`',
        {
          attachments: [getBackToMenuButton()]
        }
      );

    case '4':
      const applications = db.getApplicationsByUser(userId);
      if (applications.length === 0) {
        return ctx.reply('📭 У вас пока нет отправленных заявок.\n\nИспользуйте /apply <ID проекта> для подачи заявки.', {
          attachments: [getBackToMenuButton()]
        });
      }
      let appsText = '📋 *Ваши заявки:*\n\n';
      applications.forEach((app, index) => {
        const project = db.getProjectById(app.projectId);
        const statusEmoji = app.status === 'pending' ? '⏳' : app.status === 'accepted' ? '✅' : '❌';
        appsText += `${index + 1}. ${statusEmoji} *${project?.title || 'Неизвестный проект'}*\n`;
        appsText += `   Статус: ${app.status === 'pending' ? 'Ожидает рассмотрения' : app.status === 'accepted' ? 'Принята' : 'Отклонена'}\n\n`;
      });
      return ctx.reply(appsText, {
        attachments: [getBackToMenuButton()]
      });

    case '5':
      return ctx.reply(commandHandlers.getHelp(), {
        attachments: [getBackToMenuButton()]
      });
  }
});

// Обработка ошибок
bot.catch((error: any, ctx) => {
  console.error('❌ Ошибка в боте:', error);
  if (ctx) {
    ctx.reply('❌ Произошла ошибка при обработке вашего запроса. Попробуйте еще раз или используйте /start для главного меню.').catch(console.error);
  }
});

// Запускаем бота
bot.start();
