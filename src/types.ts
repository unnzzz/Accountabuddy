export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  catIcon: string;
  color: string;
  notifications: Notification[];
}

export interface Notification {
  id: string;
  type: 'team-invite' | 'goal-invite';
  fromUserId: string;
  goalId?: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface Task {
  id: string;
  name: string;
  description: string;
  link?: string;
  day: number;
  taskType?: 'learning' | 'practice'; // Type of task
  completed: {
    [userId: string]: boolean;
  };
  completedAt?: {
    [userId: string]: string; // ISO timestamp when task was completed
  };
}

export interface Goal {
  id: string;
  name: string;
  title?: string; // Add title field for diary header
  description?: string; // Add description field
  createdBy: string;
  createdAt: string;
  updatedAt?: string; // Track when goal was last updated for real-time sync
  deadline: string;
  participants: string[];
  tasks: Task[];
  aiTasks?: Task[]; // AI-generated tasks
  currentDay: number;
  importantTopics: ImportantTopic[];
  isPublic: boolean;
  whiteboardEntries: WhiteboardEntry[];
  canvasDrawings: { [day: number]: string }; // base64 image data per day
  diaryEntries?: DiaryEntry[]; // Add diary entries to goal for real-time sync
  moodEntries?: MoodEntry[]; // Add mood entries to goal for real-time sync
}

export interface ImportantTopic {
  id: string;
  content: string;
  createdBy: string;
  createdAt: string;
}

export interface WhiteboardEntry {
  id: string;
  content: string;
  type: 'text' | 'image';
  imageUrl?: string;
  createdBy: string;
  createdAt: string;
  day: number;
  position?: { x: number; y: number };
}

export interface MoodEntry {
  id: string;
  imageUrl: string;
  type: 'photo' | 'gif' | 'camera';
  userId: string;
  day: number;
  createdAt: string;
}

export interface DiaryEntry {
  id: string;
  content: string;
  userId: string;
  day: number;
  date: string;
  comments: DiaryComment[];
}

export interface DiaryComment {
  id: string;
  lineIndex: number;
  content: string;
  userId: string;
  createdAt: string;
  position: { x: number; y: number };
  selectedText?: string; // The text that was selected when commenting
}

export interface HistoryData {
  whiteboards: WhiteboardEntry[];
  diaries: DiaryEntry[];
  tasks: Task[];
  moods: MoodEntry[];
}