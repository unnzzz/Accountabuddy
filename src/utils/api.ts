import { projectId, publicAnonKey } from './supabase/info';
import { User, Goal, HistoryData } from '../types';

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-d4b588e8`;

console.log('API Base URL:', API_BASE);
console.log('Project ID:', projectId);
console.log('Public Anon Key:', publicAnonKey ? 'Present' : 'Missing');

const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${publicAnonKey}`,
};

// Fetch with timeout wrapper to prevent hanging requests
async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number = 60000): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return response;
  } catch (error) {
    clearTimeout(timeout);
    if (error.name === 'AbortError') {
      throw new Error(`Request timed out after ${timeoutMs / 1000}s. Your data may be too large - try running the cleanup migration.`);
    }
    throw error;
  }
}

// Health check function
export async function healthCheck(): Promise<boolean> {
  try {
    const url = `${API_BASE}/health`;
    console.log('🔍 Health check starting...');
    console.log('   URL:', url);
    console.log('   Authorization:', headers.Authorization ? 'Present ✓' : 'Missing ✗');
    
    const response = await fetchWithTimeout(url, {
      method: 'GET',
      headers,
    });
    
    console.log('   Response status:', response.status, response.statusText);
    
    if (!response.ok) {
      console.error('❌ Health check failed with status:', response.status);
      const text = await response.text();
      console.error('   Response body:', text);
      return false;
    }
    
    const data = await response.json();
    console.log('✅ Health check response:', data);
    
    if (data.status === 'ok') {
      console.log('🎉 Server is healthy and ready!');
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('❌ Health check error:', error);
    console.error('   Error type:', error.name);
    console.error('   Error message:', error.message);
    return false;
  }
}

// ========== USER API ==========

export async function signup(userData: {
  username: string;
  email: string;
  password: string;
  catIcon: string;
  color: string;
}): Promise<User> {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/signup`, {
      method: 'POST',
      headers,
      body: JSON.stringify(userData),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Signup failed');
    }
    
    return data.user;
  } catch (error) {
    console.error('Signup API error:', error);
    throw error;
  }
}

export async function login(email: string, password: string): Promise<User> {
  try {
    console.log('🔑 Login attempt:', { email, passwordLength: password.length });
    
    const response = await fetchWithTimeout(`${API_BASE}/login`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ email, password }),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      console.error('❌ Login failed:', data.error);
      
      // Better error message with hint
      const errorMessage = data.hint 
        ? `${data.error}\n\n💡 ${data.hint}` 
        : data.error || 'Login failed';
      
      throw new Error(errorMessage);
    }
    
    console.log('✅ Login successful:', data.user.username);
    return data.user;
  } catch (error) {
    console.error('Login API error:', error);
    throw error;
  }
}

export async function getAllUsers(): Promise<User[]> {
  try {
    console.log('📋 Fetching all users from database...');
    
    const response = await fetchWithTimeout(`${API_BASE}/users`, {
      method: 'GET',
      headers,
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to fetch users');
    }
    
    const data = await response.json();
    const users = data.users || [];
    
    console.log(`📋 Found ${users.length} users in database:`);
    users.forEach((u: User) => {
      console.log(`   - ${u.username} (${u.email})`);
    });
    
    return users;
  } catch (error) {
    console.error('Get all users API error:', error);
    // Return empty array instead of throwing to allow app to work with no users
    return [];
  }
}

export async function updateUser(user: User): Promise<User> {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/users/${user.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(user),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to update user');
    }
    
    return data.user;
  } catch (error) {
    console.error('Update user API error:', error);
    throw error;
  }
}

export async function deleteUser(userId: string): Promise<void> {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/users/${userId}`, {
      method: 'DELETE',
      headers,
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to delete user');
    }
  } catch (error) {
    console.error('Delete user API error:', error);
    throw error;
  }
}

// ========== GOAL API ==========

export async function createGoal(goal: Goal): Promise<Goal> {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/goals`, {
      method: 'POST',
      headers,
      body: JSON.stringify(goal),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to create goal');
    }
    
    return data.goal;
  } catch (error) {
    console.error('Create goal API error:', error);
    throw error;
  }
}

export async function getAllGoals(): Promise<Goal[]> {
  try {
    console.log('📋 Fetching all goals from database...');
    console.log('   API URL:', `${API_BASE}/goals`);
    
    const response = await fetchWithTimeout(`${API_BASE}/goals`, {
      method: 'GET',
      headers,
    });
    
    console.log('   Response status:', response.status, response.statusText);
    
    if (!response.ok) {
      const data = await response.json();
      console.error('❌ Failed to fetch goals:', data.error);
      throw new Error(data.error || 'Failed to fetch goals');
    }
    
    const data = await response.json();
    const goals = data.goals || [];
    console.log(`📋 Successfully fetched ${goals.length} goals from database`);
    return goals;
  } catch (error) {
    console.error('Get all goals API error:', error);
    console.error('   Error type:', error.name);
    console.error('   Error message:', error.message);
    console.error('   This usually means the server is not running or there is a network issue');
    console.error('   Check that your Supabase Edge Functions are deployed');
    // Return empty array instead of throwing to allow app to work with no goals
    return [];
  }
}

export async function updateGoal(goal: Goal): Promise<Goal> {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/goals/${goal.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(goal),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to update goal');
    }
    
    return data.goal;
  } catch (error) {
    console.error('Update goal API error:', error);
    throw error;
  }
}

export async function deleteGoal(goalId: string): Promise<void> {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/goals/${goalId}`, {
      method: 'DELETE',
      headers,
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to delete goal');
    }
  } catch (error) {
    console.error('Delete goal API error:', error);
    throw error;
  }
}

// ========== CANVAS API (Separate storage to avoid memory issues) ==========

export async function saveCanvas(goalId: string, day: number, dataUrl: string): Promise<void> {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/canvas/${goalId}/${day}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ dataUrl }),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to save canvas');
    }
  } catch (error) {
    console.error('Save canvas API error:', error);
    throw error;
  }
}

export async function getCanvas(goalId: string, day: number): Promise<string | null> {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/canvas/${goalId}/${day}`, {
      method: 'GET',
      headers,
    });
    
    if (!response.ok) {
      // Canvas doesn't exist yet, return null
      return null;
    }
    
    const data = await response.json();
    return data.dataUrl || null;
  } catch (error) {
    console.error('Get canvas API error:', error);
    return null;
  }
}

export async function deleteCanvas(goalId: string, day: number): Promise<void> {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/canvas/${goalId}/${day}`, {
      method: 'DELETE',
      headers,
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to delete canvas');
    }
  } catch (error) {
    console.error('Delete canvas API error:', error);
    throw error;
  }
}

// ========== HISTORY API ==========

export async function getHistory(): Promise<HistoryData> {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/history`, {
      method: 'GET',
      headers,
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to fetch history');
    }
    
    const data = await response.json();
    return data.historyData || { whiteboards: [], diaries: [], tasks: [] };
  } catch (error) {
    console.error('Get history API error:', error);
    // Return empty history instead of throwing
    return { whiteboards: [], diaries: [], tasks: [] };
  }
}

export async function updateHistory(historyData: HistoryData): Promise<HistoryData> {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/history`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(historyData),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to update history');
    }
    
    return data.historyData;
  } catch (error) {
    console.error('Update history API error:', error);
    throw error;
  }
}