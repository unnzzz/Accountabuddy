import { User, Goal, HistoryData } from '../types';
import * as api from './api';

// CLOUD ONLY - Works across all devices worldwide
// All data is stored in Supabase database

// ========== USER STORAGE ==========

export async function signup(userData: {
  username: string;
  email: string;
  password: string;
  catIcon: string;
  color: string;
}): Promise<User> {
  return await api.signup(userData);
}

export async function login(email: string, password: string): Promise<User> {
  return await api.login(email, password);
}

export async function getAllUsers(): Promise<User[]> {
  const users = await api.getAllUsers();
  // Filter out any null or invalid entries
  return users.filter(u => u && u.id && u.username && u.email);
}

export async function updateUser(user: User): Promise<User> {
  return await api.updateUser(user);
}

export async function deleteUser(userId: string): Promise<void> {
  return await api.deleteUser(userId);
}

// ========== GOAL STORAGE ==========

export async function createGoal(goal: Goal): Promise<Goal> {
  return await api.createGoal(goal);
}

export async function getAllGoals(): Promise<Goal[]> {
  return await api.getAllGoals();
}

export async function updateGoal(goal: Goal): Promise<Goal> {
  // Always set updatedAt timestamp for real-time sync
  const goalWithTimestamp = {
    ...goal,
    updatedAt: new Date().toISOString()
  };
  return await api.updateGoal(goalWithTimestamp);
}

export async function deleteGoal(goalId: string): Promise<void> {
  return await api.deleteGoal(goalId);
}

// ========== CANVAS STORAGE (Separate from goals to avoid memory issues) ==========

export async function saveCanvas(goalId: string, day: number, dataUrl: string): Promise<void> {
  return await api.saveCanvas(goalId, day, dataUrl);
}

export async function getCanvas(goalId: string, day: number): Promise<string | null> {
  return await api.getCanvas(goalId, day);
}

export async function deleteCanvas(goalId: string, day: number): Promise<void> {
  return await api.deleteCanvas(goalId, day);
}

// ========== HISTORY STORAGE ==========

export async function getHistory(): Promise<HistoryData> {
  return await api.getHistory();
}

export async function updateHistory(historyData: HistoryData): Promise<HistoryData> {
  return await api.updateHistory(historyData);
}