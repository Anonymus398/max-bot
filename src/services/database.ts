import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import { Project, ProjectApplication, Task, User } from '../types';

interface Database {
  projects: Project[];
  applications: ProjectApplication[];
  tasks: Task[];
  users: User[];
}

export class DatabaseService {
  private dbPath: string;
  private db: Database;

  constructor(dbPath: string = './data/database.json') {
    this.dbPath = dbPath;
    this.db = this.loadDatabase();
  }

  private loadDatabase(): Database {
    const dir = dirname(this.dbPath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }

    if (!existsSync(this.dbPath)) {
      const initialDb: Database = {
        projects: [],
        applications: [],
        tasks: [],
        users: []
      };
      writeFileSync(this.dbPath, JSON.stringify(initialDb, null, 2));
      return initialDb;
    }

    const data = readFileSync(this.dbPath, 'utf-8');
    return JSON.parse(data);
  }

  private saveDatabase(): void {
    writeFileSync(this.dbPath, JSON.stringify(this.db, null, 2));
  }

  // Projects
  getProjects(): Project[] {
    return this.db.projects;
  }

  getProjectById(id: string): Project | undefined {
    return this.db.projects.find(p => p.id === id);
  }

  getProjectsByCreator(creatorId: string): Project[] {
    return this.db.projects.filter(p => p.creatorId === creatorId);
  }

  createProject(project: Project): Project {
    this.db.projects.push(project);
    this.saveDatabase();
    return project;
  }

  updateProject(id: string, updates: Partial<Project>): Project | null {
    const index = this.db.projects.findIndex(p => p.id === id);
    if (index === -1) return null;

    this.db.projects[index] = { ...this.db.projects[index], ...updates, updatedAt: new Date().toISOString() };
    this.saveDatabase();
    return this.db.projects[index];
  }

  // Applications
  getApplicationsByProject(projectId: string): ProjectApplication[] {
    return this.db.applications.filter(a => a.projectId === projectId);
  }

  getApplicationsByUser(userId: string): ProjectApplication[] {
    return this.db.applications.filter(a => a.userId === userId);
  }

  getApplicationById(id: string): ProjectApplication | undefined {
    return this.db.applications.find(a => a.id === id);
  }

  createApplication(application: ProjectApplication): ProjectApplication {
    this.db.applications.push(application);
    this.saveDatabase();
    return application;
  }

  updateApplication(id: string, updates: Partial<ProjectApplication>): ProjectApplication | null {
    const index = this.db.applications.findIndex(a => a.id === id);
    if (index === -1) return null;

    this.db.applications[index] = { ...this.db.applications[index], ...updates };
    this.saveDatabase();
    return this.db.applications[index];
  }

  // Tasks
  getTasksByProject(projectId: string): Task[] {
    return this.db.tasks.filter(t => t.projectId === projectId);
  }

  getTaskById(id: string): Task | undefined {
    return this.db.tasks.find(t => t.id === id);
  }

  createTask(task: Task): Task {
    this.db.tasks.push(task);
    this.saveDatabase();
    return task;
  }

  updateTask(id: string, updates: Partial<Task>): Task | null {
    const index = this.db.tasks.findIndex(t => t.id === id);
    if (index === -1) return null;

    this.db.tasks[index] = { ...this.db.tasks[index], ...updates, updatedAt: new Date().toISOString() };
    this.saveDatabase();
    return this.db.tasks[index];
  }

  // Users
  getUserById(id: string): User | undefined {
    return this.db.users.find(u => u.id === id);
  }

  createOrUpdateUser(user: User): User {
    const index = this.db.users.findIndex(u => u.id === user.id);
    if (index === -1) {
      this.db.users.push(user);
    } else {
      this.db.users[index] = user;
    }
    this.saveDatabase();
    return user;
  }
}

