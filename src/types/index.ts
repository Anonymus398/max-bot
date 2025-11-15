// Типы для проектной деятельности

export enum ProjectStatus {
  DRAFT = 'draft',
  RECRUITING = 'recruiting',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export enum UserRole {
  CREATOR = 'creator',
  MEMBER = 'member',
  APPLICANT = 'applicant'
}

export enum TaskStatus {
  TODO = 'todo',
  IN_PROGRESS = 'in_progress',
  REVIEW = 'review',
  DONE = 'done'
}

export interface User {
  id: string;
  name: string;
  skills: string[];
  email?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  creatorId: string;
  creatorName: string;
  status: ProjectStatus;
  requiredSkills: string[];
  maxMembers: number;
  currentMembers: string[]; // user IDs
  applicants: string[]; // user IDs
  createdAt: string;
  updatedAt: string;
  tags: string[];
}

export interface ProjectApplication {
  id: string;
  projectId: string;
  userId: string;
  userName: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  appliedAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  assigneeId?: string;
  assigneeName?: string;
  status: TaskStatus;
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  userId: string;
  userName: string;
  role: UserRole;
  joinedAt: string;
}


