import { Goal, User } from '../types';
import * as api from './api';

// Real-time sync manager - ENABLED POLLING FOR NOTIFICATIONS
// Goals are fetched on-demand, but user notifications poll for real-time updates
class RealtimeSync {
  private pollInterval: number = 30000; // Poll every 30 seconds (reduced from 10s to avoid timeouts)
  private goalIntervalId: NodeJS.Timeout | null = null;
  private userIntervalId: NodeJS.Timeout | null = null;
  private currentGoalId: string | null = null;
  private currentUserId: string | null = null;
  private onGoalUpdate: ((goal: Goal) => void) | null = null;
  private onUserUpdate: ((user: User) => void) | null = null;
  private lastGoalUpdateTime: number = 0;
  private lastUserUpdateTime: number = 0;
  private pollingEnabled: boolean = true; // ENABLED for real-time notifications
  private consecutiveErrors: number = 0; // Track errors to back off if needed

  /**
   * Enable or disable polling
   */
  setPollingEnabled(enabled: boolean) {
    this.pollingEnabled = enabled;
    if (!enabled) {
      this.stopSyncing();
    }
  }

  /**
   * Start syncing a specific goal - ONLY IF POLLING IS ENABLED
   */
  startSyncingGoal(goalId: string, onUpdate: (goal: Goal) => void) {
    this.currentGoalId = goalId;
    this.onGoalUpdate = onUpdate;
    this.lastGoalUpdateTime = Date.now();

    console.log('📍 Goal tracking set:', goalId);
    
    // Only start interval if explicitly enabled
    if (this.pollingEnabled) {
      this.stopSyncingGoal();
      this.goalIntervalId = setInterval(async () => {
        await this.checkForGoalUpdates();
      }, this.pollInterval);
      console.log('🔄 Real-time sync started for goal (polling every', this.pollInterval / 1000, 'seconds)');
    }
  }

  /**
   * Start syncing user data (notifications, etc.) - ONLY IF POLLING IS ENABLED
   */
  startSyncingUser(userId: string, onUpdate: (user: User) => void) {
    this.currentUserId = userId;
    this.onUserUpdate = onUpdate;
    this.lastUserUpdateTime = Date.now();

    console.log('📍 User tracking set:', userId);
    
    // Only start interval if explicitly enabled
    if (this.pollingEnabled) {
      this.stopSyncingUser();
      this.userIntervalId = setInterval(async () => {
        await this.checkForUserUpdates();
      }, this.pollInterval);
      console.log('🔔 Real-time sync started for user notifications (polling every', this.pollInterval / 1000, 'seconds)');
    }
  }

  /**
   * Manually refresh the current goal (call this from UI)
   */
  async manualRefreshGoal(): Promise<Goal | null> {
    if (!this.currentGoalId) return null;

    try {
      const allGoals = await api.getAllGoals();
      const updatedGoal = allGoals.find(g => g.id === this.currentGoalId);

      if (updatedGoal && this.onGoalUpdate) {
        this.onGoalUpdate(updatedGoal);
        this.lastGoalUpdateTime = Date.now();
        return updatedGoal;
      }
      return null;
    } catch (error) {
      console.error('❌ Error refreshing goal:', error);
      return null;
    }
  }

  /**
   * Manually refresh the current user (call this from UI)
   */
  async manualRefreshUser(): Promise<User | null> {
    if (!this.currentUserId) return null;

    try {
      const allUsers = await api.getAllUsers();
      const updatedUser = allUsers.find(u => u.id === this.currentUserId);

      if (updatedUser && this.onUserUpdate) {
        this.onUserUpdate(updatedUser);
        return updatedUser;
      }
      return null;
    } catch (error) {
      console.error('❌ Error refreshing user:', error);
      return null;
    }
  }

  /**
   * Check for updates to the current goal
   */
  private async checkForGoalUpdates() {
    if (!this.currentGoalId || !this.onGoalUpdate) return;

    try {
      // Fetch only the specific goal we're tracking
      const allGoals = await api.getAllGoals();
      const updatedGoal = allGoals.find(g => g.id === this.currentGoalId);

      if (updatedGoal) {
        // Check if the goal has been updated since last check
        const goalUpdateTime = new Date(updatedGoal.updatedAt || updatedGoal.createdAt).getTime();
        
        if (goalUpdateTime > this.lastGoalUpdateTime) {
          console.log('✨ Goal updated! Syncing changes...');
          this.onGoalUpdate(updatedGoal);
          this.lastGoalUpdateTime = Date.now();
        }
      }
    } catch (error) {
      console.error('❌ Error checking for goal updates:', error);
      this.consecutiveErrors++;
      if (this.consecutiveErrors >= 3) {
        console.log('⚠️ Too many consecutive errors, stopping goal sync');
        this.stopSyncingGoal();
      }
    }
  }

  /**
   * Check for updates to the current user (notifications, etc.)
   * OPTIMIZATION: Only sync when actively viewing notifications
   */
  private async checkForUserUpdates() {
    if (!this.currentUserId || !this.onUserUpdate) return;

    try {
      // Fetch all users and find the current one
      const allUsers = await api.getAllUsers();
      const updatedUser = allUsers.find(u => u.id === this.currentUserId);

      if (updatedUser) {
        // Only update if notifications changed
        this.onUserUpdate(updatedUser);
      }
    } catch (error) {
      console.error('❌ Error checking for user updates:', error);
      this.consecutiveErrors++;
      if (this.consecutiveErrors >= 3) {
        console.log('⚠️ Too many consecutive errors, stopping user sync');
        this.stopSyncingUser();
      }
    }
  }

  /**
   * Stop syncing goal
   */
  stopSyncingGoal() {
    if (this.goalIntervalId) {
      clearInterval(this.goalIntervalId);
      this.goalIntervalId = null;
      console.log('⏹️ Real-time goal sync stopped');
    }
    this.currentGoalId = null;
    this.onGoalUpdate = null;
    this.consecutiveErrors = 0; // Reset error count
  }

  /**
   * Stop syncing user
   */
  stopSyncingUser() {
    if (this.userIntervalId) {
      clearInterval(this.userIntervalId);
      this.userIntervalId = null;
      console.log('⏹️ Real-time user sync stopped');
    }
    this.currentUserId = null;
    this.onUserUpdate = null;
    this.consecutiveErrors = 0; // Reset error count
  }

  /**
   * Stop all syncing
   */
  stopSyncing() {
    this.stopSyncingGoal();
    this.stopSyncingUser();
  }

  /**
   * Change poll interval (in milliseconds)
   */
  setPollInterval(interval: number) {
    this.pollInterval = interval;
    // Restart syncing if active
    if (this.currentGoalId && this.onGoalUpdate) {
      const goalId = this.currentGoalId;
      const onUpdate = this.onGoalUpdate;
      this.startSyncingGoal(goalId, onUpdate);
    }
    if (this.currentUserId && this.onUserUpdate) {
      const userId = this.currentUserId;
      const onUpdate = this.onUserUpdate;
      this.startSyncingUser(userId, onUpdate);
    }
  }
}

// Export singleton instance
export const realtimeSync = new RealtimeSync();