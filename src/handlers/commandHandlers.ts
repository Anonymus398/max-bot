import { ProjectService } from '../services/projectService';
import { DatabaseService } from '../services/database';
import { ProjectStatus } from '../types';

export class CommandHandlers {
  constructor(
    private projectService: ProjectService,
    private db: DatabaseService
  ) {}

  // Главное меню
  getMainMenu(): string {
    return `🎯 *Проектная деятельность*

Выберите действие:

1️⃣ *Список проектов* - просмотреть доступные проекты
2️⃣ *Мои проекты* - проекты, в которых вы участвуете
3️⃣ *Создать проект* - предложить новый проект
4️⃣ *Мои заявки* - статус ваших заявок
5️⃣ *Помощь* - справка по использованию

Используйте команды или кнопки для навигации.`;
  }

  // Список проектов
  formatProjectsList(projects: any[]): string {
    if (projects.length === 0) {
      return '📭 Пока нет доступных проектов.\n\nСоздайте первый проект командой /create_project';
    }

    let message = `📋 *Доступные проекты* (${projects.length}):\n\n`;

    projects.forEach((project, index) => {
      const membersCount = project.currentMembers.length;
      const slotsLeft = project.maxMembers - membersCount;
      const statusEmoji = project.status === 'recruiting' ? '🔍' : '⚙️';

      message += `${index + 1}. ${statusEmoji} *${project.title}*\n`;
      message += `   👤 Участников: ${membersCount}/${project.maxMembers} ${slotsLeft > 0 ? `(${slotsLeft} мест)` : '(набран)'}\n`;
      message += `   🏷️ Навыки: ${project.requiredSkills.join(', ')}\n`;
      message += `   📝 ID: \`${project.id}\`\n\n`;
    });

    message += 'Используйте /project <ID> для просмотра деталей проекта';
    return message;
  }

  // Детали проекта
  formatProjectDetails(project: any, applications: any[] = []): string {
    const membersCount = project.currentMembers.length;
    const slotsLeft = project.maxMembers - membersCount;
    const statusText = {
      [ProjectStatus.DRAFT]: 'Черновик',
      [ProjectStatus.RECRUITING]: 'Набор команды',
      [ProjectStatus.IN_PROGRESS]: 'В работе',
      [ProjectStatus.COMPLETED]: 'Завершен',
      [ProjectStatus.CANCELLED]: 'Отменен'
    };

    let message = `📌 *${project.title}*\n\n`;
    message += `📝 *Описание:*\n${project.description}\n\n`;
    message += `👤 *Создатель:* ${project.creatorName}\n`;
    message += `📊 *Статус:* ${statusText[project.status as ProjectStatus]}\n`;
    message += `👥 *Участники:* ${membersCount}/${project.maxMembers}\n`;
    message += `🏷️ *Требуемые навыки:* ${project.requiredSkills.join(', ')}\n`;
    if (project.tags.length > 0) {
      message += `#️⃣ *Теги:* ${project.tags.join(', ')}\n`;
    }
    message += `📅 *Создан:* ${new Date(project.createdAt).toLocaleDateString('ru-RU')}\n\n`;

    if (project.status === ProjectStatus.RECRUITING && slotsLeft > 0) {
      message += `✅ *Есть свободные места* (${slotsLeft})\n`;
      message += `Используйте /apply <ID> для отклика на проект\n\n`;
    }

    if (project.creatorId && applications.length > 0) {
      message += `📬 *Заявки на участие:* ${applications.length}\n`;
      message += `Используйте /applications ${project.id} для просмотра заявок\n`;
    }

    return message;
  }

  // Форматирование заявок
  formatApplications(applications: any[]): string {
    if (applications.length === 0) {
      return '📭 Нет заявок на участие';
    }

    let message = `📬 *Заявки на участие* (${applications.length}):\n\n`;

    applications.forEach((app, index) => {
      const statusEmoji: Record<string, string> = {
        pending: '⏳',
        accepted: '✅',
        rejected: '❌'
      };
      const emoji = statusEmoji[app.status] || '❓';

      message += `${index + 1}. ${emoji} *${app.userName}*\n`;
      message += `   📝 ${app.message}\n`;
      message += `   📅 ${new Date(app.appliedAt).toLocaleDateString('ru-RU')}\n`;
      message += `   ID: \`${app.id}\`\n\n`;
    });

    return message;
  }

  // Форматирование задач
  formatTasks(tasks: any[]): string {
    if (tasks.length === 0) {
      return '📭 Нет задач в проекте';
    }

    const statusEmoji = {
      todo: '📋',
      in_progress: '⚙️',
      review: '👀',
      done: '✅'
    };

    const priorityEmoji = {
      low: '🟢',
      medium: '🟡',
      high: '🔴'
    };

    let message = `📋 *Задачи проекта* (${tasks.length}):\n\n`;

    tasks.forEach((task, index) => {
      message += `${index + 1}. ${statusEmoji[task.status as keyof typeof statusEmoji]} ${priorityEmoji[task.priority as keyof typeof priorityEmoji]} *${task.title}*\n`;
      if (task.assigneeName) {
        message += `   👤 Исполнитель: ${task.assigneeName}\n`;
      }
      if (task.dueDate) {
        message += `   📅 Срок: ${new Date(task.dueDate).toLocaleDateString('ru-RU')}\n`;
      }
      message += `   ID: \`${task.id}\`\n\n`;
    });

    return message;
  }

  // Помощь
  getHelp(): string {
    return `📖 *Справка по использованию бота*

*Основные команды:*

/start - Главное меню
/projects - Список доступных проектов
/my_projects - Мои проекты
/create_project - Создать новый проект
/project <ID> - Детали проекта
/apply <ID> - Откликнуться на проект
/applications <ID> - Заявки на проект (для создателя)
/tasks <ID> - Задачи проекта
/create_task <ID> - Создать задачу
/help - Эта справка

*Примеры:*
\`/project abc123\` - просмотреть проект с ID abc123
\`/apply abc123\` - откликнуться на проект abc123

*Быстрые действия:*
Используйте кнопки в меню для быстрого доступа к функциям.`;
  }
}


