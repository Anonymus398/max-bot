import { DatabaseService } from './database';
import { Project, ProjectStatus, ProjectApplication, User, Task, TaskStatus } from '../types';

export class ProjectService {
  constructor(private db: DatabaseService) {}

  // Получить все активные проекты
  getActiveProjects(): Project[] {
    return this.db.getProjects().filter(
      p => p.status === ProjectStatus.RECRUITING || p.status === ProjectStatus.IN_PROGRESS
    );
  }

  // Получить проекты по фильтрам
  getProjectsByFilters(filters: {
    status?: ProjectStatus;
    skills?: string[];
    search?: string;
  }): Project[] {
    let projects = this.db.getProjects();

    if (filters.status) {
      projects = projects.filter(p => p.status === filters.status);
    }

    if (filters.skills && filters.skills.length > 0) {
      projects = projects.filter(p =>
        filters.skills!.some(skill => p.requiredSkills.includes(skill))
      );
    }

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      projects = projects.filter(
        p =>
          p.title.toLowerCase().includes(searchLower) ||
          p.description.toLowerCase().includes(searchLower) ||
          p.tags.some(tag => tag.toLowerCase().includes(searchLower))
      );
    }

    return projects;
  }

  // Создать новый проект
  createProject(data: {
    title: string;
    description: string;
    creatorId: string;
    creatorName: string;
    requiredSkills: string[];
    maxMembers: number;
    tags: string[];
  }): Project {
    const project: Project = {
      id: this.generateId(),
      title: data.title,
      description: data.description,
      creatorId: data.creatorId,
      creatorName: data.creatorName,
      status: ProjectStatus.RECRUITING,
      requiredSkills: data.requiredSkills,
      maxMembers: data.maxMembers,
      currentMembers: [data.creatorId],
      applicants: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      tags: data.tags
    };

    return this.db.createProject(project);
  }

  // Откликнуться на проект
  applyToProject(projectId: string, userId: string, userName: string, message: string): ProjectApplication {
    const project = this.db.getProjectById(projectId);
    if (!project) {
      throw new Error('Проект не найден');
    }

    if (project.currentMembers.includes(userId)) {
      throw new Error('Вы уже являетесь участником этого проекта');
    }

    if (project.applicants.includes(userId)) {
      throw new Error('Вы уже откликнулись на этот проект');
    }

    const application: ProjectApplication = {
      id: this.generateId(),
      projectId,
      userId,
      userName,
      message,
      status: 'pending',
      appliedAt: new Date().toISOString()
    };

    this.db.createApplication(application);
    project.applicants.push(userId);
    this.db.updateProject(projectId, { applicants: project.applicants });

    return application;
  }

  // Принять заявку
  acceptApplication(applicationId: string, projectId: string): { project: Project; application: ProjectApplication } {
    const application = this.db.getApplicationById(applicationId);
    if (!application || application.projectId !== projectId) {
      throw new Error('Заявка не найдена');
    }

    const project = this.db.getProjectById(projectId);
    if (!project) {
      throw new Error('Проект не найден');
    }

    if (project.currentMembers.length >= project.maxMembers) {
      throw new Error('Проект уже набран');
    }

    // Обновляем заявку
    const updatedApplication = this.db.updateApplication(applicationId, { status: 'accepted' });
    if (!updatedApplication) {
      throw new Error('Ошибка обновления заявки');
    }

    // Добавляем участника
    project.currentMembers.push(application.userId);
    project.applicants = project.applicants.filter(id => id !== application.userId);

    // Если проект набран, меняем статус
    if (project.currentMembers.length >= project.maxMembers) {
      project.status = ProjectStatus.IN_PROGRESS;
    }

    const updatedProject = this.db.updateProject(projectId, {
      currentMembers: project.currentMembers,
      applicants: project.applicants,
      status: project.status
    });

    if (!updatedProject) {
      throw new Error('Ошибка обновления проекта');
    }

    return { project: updatedProject, application: updatedApplication };
  }

  // Отклонить заявку
  rejectApplication(applicationId: string): ProjectApplication {
    const application = this.db.getApplicationById(applicationId);
    if (!application) {
      throw new Error('Заявка не найдена');
    }

    const updatedApplication = this.db.updateApplication(applicationId, { status: 'rejected' });
    if (!updatedApplication) {
      throw new Error('Ошибка обновления заявки');
    }

    // Удаляем из списка заявок проекта
    const project = this.db.getProjectById(application.projectId);
    if (project) {
      project.applicants = project.applicants.filter(id => id !== application.userId);
      this.db.updateProject(application.projectId, { applicants: project.applicants });
    }

    return updatedApplication;
  }

  // Получить команду проекта
  getProjectTeam(projectId: string): User[] {
    const project = this.db.getProjectById(projectId);
    if (!project) {
      return [];
    }

    return project.currentMembers
      .map(userId => this.db.getUserById(userId))
      .filter((user): user is User => user !== undefined);
  }

  // Создать задачу
  createTask(data: {
    projectId: string;
    title: string;
    description: string;
    assigneeId?: string;
    assigneeName?: string;
    priority: 'low' | 'medium' | 'high';
    dueDate?: string;
  }): Task {
    const task: Task = {
      id: this.generateId(),
      projectId: data.projectId,
      title: data.title,
      description: data.description,
      assigneeId: data.assigneeId,
      assigneeName: data.assigneeName,
      status: TaskStatus.TODO,
      priority: data.priority,
      dueDate: data.dueDate,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    return this.db.createTask(task);
  }

  // Получить задачи проекта
  getProjectTasks(projectId: string): Task[] {
    return this.db.getTasksByProject(projectId);
  }

  // Обновить статус задачи
  updateTaskStatus(taskId: string, status: Task['status']): Task {
    const task = this.db.updateTask(taskId, { status });
    if (!task) {
      throw new Error('Задача не найдена');
    }
    return task;
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}


