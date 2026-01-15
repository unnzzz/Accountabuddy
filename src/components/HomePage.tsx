import { useState, useEffect } from 'react';
import { User, Goal, HistoryData } from '../types';
import PixelIcon from './PixelIcon';
import CatDoodle from './CatDoodle';
import ProgressBento from './ProgressBento';
import ChecklistBento from './ChecklistBento';
import WhiteboardBento from './WhiteboardBento';
import DiaryBento from './DiaryBento';
import ImportantTopicsBento from './ImportantTopicsBento';
import HistoryTab from './HistoryTab';
import GoalsTab from './GoalsTab';
import PartnerManagement from './PartnerManagement';
import GoalCreationModal from './GoalCreationModal';
import BrowseGoals from './BrowseGoals';
import NotificationCenter from './NotificationCenter';
import UserSearchInvite from './UserSearchInvite';
import AllGoalsHistory from './AllGoalsHistory';
import MoodBento from './MoodBento';
import * as storage from '../utils/storage';
import { realtimeSync } from '../utils/realtime';

interface HomePageProps {
  currentUser: User;
  users: User[];
  allGoals: Goal[];
  currentGoal: Goal | null;
  onCreateGoal: (goal: Goal) => void;
  onJoinGoal: (goal: Goal) => void;
  setCurrentGoal: (goal: Goal | null) => void;
  onSwitchUser: (userId: string) => void;
  onLogout: () => void;
  onUpdateUser: (user: User) => void;
  onUpdateUsers: (users: User[]) => void;
  onDeleteAccount: (userId: string) => void;
  onDeleteGoal: (goalId: string) => void;
  onUpdateGoals: (goals: Goal[]) => void;
  showCleanupBanner?: boolean;
  runCleanupMigration?: () => void;
  cleanupRunning?: boolean;
}

export default function HomePage({ currentUser, users, allGoals, currentGoal, onCreateGoal, onJoinGoal, setCurrentGoal, onSwitchUser, onLogout, onUpdateUser, onUpdateUsers, onDeleteAccount, onDeleteGoal, onUpdateGoals, showCleanupBanner, runCleanupMigration, cleanupRunning }: HomePageProps) {
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showBrowseGoals, setShowBrowseGoals] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'history' | 'goals'>('home');
  const [showPartnerManagement, setShowPartnerManagement] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [historyData, setHistoryData] = useState<HistoryData>({ whiteboards: [], diaries: [], tasks: [], moods: [] });
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserSearch, setShowUserSearch] = useState(false);
  const [showAllGoalsHistory, setShowAllGoalsHistory] = useState(false);
  const [deleteGoalId, setDeleteGoalId] = useState<string | null>(null);
  const [notificationPulse, setNotificationPulse] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingGoals, setLoadingGoals] = useState(false);
  const [hideCleanupBanner, setHideCleanupBanner] = useState(false);

  useEffect(() => {
    const savedHistory = localStorage.getItem('historyData');
    if (savedHistory) {
      setHistoryData(JSON.parse(savedHistory));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('historyData', JSON.stringify(historyData));
  }, [historyData]);

  const partner = users.find(u => u.id !== currentUser.id);

  const handleDeleteAccount = () => {
    // Add logic to delete the account
    // This is a placeholder for the actual deletion logic
    localStorage.removeItem('currentUser');
    window.location.reload();
  };

  const confirmDeleteAccount = () => {
    onDeleteAccount(currentUser.id);
    setShowDeleteConfirm(false);
  };

  const handleSendInvite = (toUserId: string, goalId: string) => {
    const goal = allGoals.find(g => g.id === goalId);
    if (!goal) return;

    console.log('📧 Sending invite to user:', toUserId, 'for goal:', goal.name);

    const notification = {
      id: `notif-${Date.now()}`,
      type: 'goal-invite' as const,
      fromUserId: currentUser.id,
      goalId: goalId,
      message: `Join my goal: ${goal.name}`,
      createdAt: new Date().toISOString(),
      read: false,
    };

    const updatedUsers = users.map(u => {
      if (u.id === toUserId) {
        console.log('✅ Adding notification to user:', u.username);
        return {
          ...u,
          notifications: [...(u.notifications || []), notification],
        };
      }
      return u;
    });

    console.log('💾 Saving updated users to database...');
    onUpdateUsers(updatedUsers);
    setShowUserSearch(false);
    alert(`Invite sent to user!`);
  };

  const handleAcceptInvite = (notificationId: string, goalId: string) => {
    const goal = allGoals.find(g => g.id === goalId);
    if (!goal) return;

    // Add current user to goal participants
    const updatedGoal = {
      ...goal,
      participants: [...goal.participants, currentUser.id],
    };

    // Update tasks to include current user
    const updatedTasks = updatedGoal.tasks.map(task => ({
      ...task,
      completed: {
        ...task.completed,
        [currentUser.id]: false,
      },
    }));

    const finalGoal = { ...updatedGoal, tasks: updatedTasks };
    onJoinGoal(finalGoal);

    // Mark notification as read
    const updatedUser = {
      ...currentUser,
      notifications: currentUser.notifications.map(n =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    };

    onUpdateUser(updatedUser);
    setShowNotifications(false);
  };

  const handleDeclineInvite = (notificationId: string) => {
    const updatedUser = {
      ...currentUser,
      notifications: currentUser.notifications.map(n =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    };

    onUpdateUser(updatedUser);
  };

  // Get all goals the current user is part of
  const myGoals = allGoals.filter(goal => 
    goal.participants.includes(currentUser.id)
  );

  const unreadNotificationCount = (currentUser.notifications || []).filter(n => !n.read).length;

  // Refresh goals from cloud
  const handleRefreshGoals = async () => {
    try {
      console.log('🔄 Refreshing goals from cloud...');
      setLoadingGoals(true);
      const latestGoals = await storage.getAllGoals();
      const latestUsers = await storage.getAllUsers();
      onUpdateGoals(latestGoals);
      onUpdateUsers(latestUsers);
      console.log('✅ Goals refreshed! Found', latestGoals.length, 'goals');
    } catch (error) {
      console.error('❌ Failed to refresh goals:', error);
      alert('Failed to refresh goals. Please try again.');
    } finally {
      setLoadingGoals(false);
    }
  };

  // Real-time sync for current goal - REDUCED POLLING TO AVOID TIMEOUTS
  useEffect(() => {
    if (currentGoal) {
      console.log('🔄 Starting real-time sync for goal:', currentGoal.name);
      
      // Start syncing this goal
      realtimeSync.startSyncingGoal(currentGoal.id, (updatedGoal) => {
        console.log('✨ Real-time update received!');
        console.log('   Mood entries:', updatedGoal.moodEntries?.length || 0);
        console.log('   Updated at:', updatedGoal.updatedAt);
        setCurrentGoal(updatedGoal);
        
        // Also update in the goals list
        onUpdateGoals(allGoals.map(g => g.id === updatedGoal.id ? updatedGoal : g));
      });

      // Cleanup on unmount or goal change
      return () => {
        realtimeSync.stopSyncingGoal();
      };
    } else {
      // Stop syncing when no goal is selected
      realtimeSync.stopSyncingGoal();
    }
  }, [currentGoal?.id]); // Only re-run when goal ID changes

  // Load all goals when switching to the goals tab
  useEffect(() => {
    if (activeTab === 'goals' && allGoals.length === 0 && !loadingGoals) {
      console.log('📋 Goals tab opened with no goals loaded - fetching all goals...');
      handleRefreshGoals();
    }
  }, [activeTab]);

  // Real-time sync for current user (notifications)
  useEffect(() => {
    console.log('🔔 Starting real-time sync for user notifications:', currentUser.username);
    
    // Start syncing user data
    realtimeSync.startSyncingUser(currentUser.id, (updatedUser) => {
      const oldNotifCount = currentUser.notifications?.length || 0;
      const newNotifCount = updatedUser.notifications?.length || 0;
      
      if (newNotifCount > oldNotifCount) {
        console.log('✨ New notification received!', newNotifCount - oldNotifCount, 'new');
        setNotificationPulse(true);
        setTimeout(() => setNotificationPulse(false), 1000);
      }
      
      // Update current user with new notification data
      onUpdateUser(updatedUser);
      
      // Also update in the users list
      onUpdateUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u));
    });

    // Cleanup on unmount
    return () => {
      realtimeSync.stopSyncingUser();
    };
  }, [currentUser.id]); // Only re-run when user ID changes

  if (!currentGoal) {
    return (
      <div className="min-h-screen p-8 relative overflow-hidden" style={{ background: '#FFFFFF' }}>
        {/* Pixel background pattern */}
        <div className="absolute inset-0 opacity-5 pointer-events-none" 
             style={{
               backgroundImage: 'repeating-linear-gradient(0deg, #000 0px, #000 2px, transparent 2px, transparent 4px), repeating-linear-gradient(90deg, #000 0px, #000 2px, transparent 2px, transparent 4px)',
               backgroundSize: '20px 20px',
               imageRendering: 'pixelated'
             }}
        />

        <div className="max-w-6xl mx-auto relative z-10">
          {/* Header */}
          <div className="bg-white rounded-xl p-6 shadow-2xl flex items-center justify-between flex-wrap gap-4 mb-8 transform hover:scale-[1.01] transition-transform" 
               style={{ 
                 border: '6px solid #000',
                 boxShadow: '12px 12px 0 rgba(0,0,0,0.3)'
               }}>
            <div className="flex items-center gap-4">
              <div className="transform hover:scale-110 transition-transform bg-purple-100 rounded-lg p-2" style={{ border: '4px solid #000' }}>
                <CatDoodle variant={parseInt(currentUser.catIcon)} color={currentUser.color} size={60} />
              </div>
              <div>
                <h2 className="text-black" style={{ fontFamily: 'var(--font-pixel)', fontSize: '20px' }}>{currentUser.username}</h2>
                <p className="text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>
                  {myGoals.length} {myGoals.length === 1 ? 'Goal' : 'Goals'}
                </p>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="px-6 py-3 rounded-lg bg-red-500 hover:bg-red-600 text-white flex items-center gap-2 transition-all transform hover:scale-105"
              style={{ 
                fontFamily: 'var(--font-pixel)',
                border: '4px solid #000',
                fontSize: '14px'
              }}
            >
              <PixelIcon name="logout" className="w-5 h-5" />
              LOGOUT
            </button>
          </div>

          {/* Floating Action Buttons */}
          <div className="fixed bottom-8 right-8 flex flex-col gap-4 z-40">
            <button
              onClick={() => setShowNotifications(true)}
              className="relative w-16 h-16 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-full shadow-2xl hover:shadow-lg transition-all transform hover:scale-110 flex items-center justify-center"
              style={{ border: '4px solid #000' }}
              title="Notifications"
            >
              <PixelIcon type="bell" size={28} className="text-white" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 w-8 h-8 bg-red-600 text-white rounded-full flex items-center justify-center"
                      style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '3px solid #000' }}>
                  {unreadNotificationCount}
                </span>
              )}
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <button
              onClick={() => setShowGoalModal(true)}
              className="flex-1 px-8 py-6 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-2xl hover:shadow-lg transition-all transform hover:scale-105 flex items-center justify-center gap-3"
              style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px', border: '4px solid #000', boxShadow: '8px 8px 0 rgba(0,0,0,0.3)' }}
            >
              <PixelIcon name="target" className="w-6 h-6" />
              CREATE NEW GOAL
            </button>
            
            <button
              onClick={() => setShowBrowseGoals(true)}
              className="flex-1 px-8 py-6 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-2xl hover:shadow-lg transition-all transform hover:scale-105 flex items-center justify-center gap-3"
              style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px', border: '4px solid #000', boxShadow: '8px 8px 0 rgba(0,0,0,0.3)' }}
            >
              <PixelIcon name="globe" className="w-6 h-6" />
              BROWSE & JOIN
            </button>
          </div>

          {/* Goals Grid */}
          {myGoals.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 shadow-2xl text-center" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
              <PixelIcon name="target" className="w-24 h-24 mx-auto mb-6 text-purple-500" />
              <h1 className="mb-4" style={{ fontFamily: 'var(--font-pixel)', fontSize: '24px' }}>No Goals Yet!</h1>
              <p className="mb-8 text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>
                Create your first goal or browse public goals to get started!
              </p>
            </div>
          ) : (
            <div>
              <h2 className="mb-6 text-black" style={{ fontFamily: 'var(--font-pixel)', fontSize: '24px' }}>MY GOALS</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myGoals.map(goal => {
                  const goalPartners = users.filter(u => goal.participants.includes(u.id));
                  const daysUntilDeadline = Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                  const totalTasks = goal.tasks.length;
                  // A task is completed only if ALL participants have completed it
                  const completedTasks = goal.tasks.filter(task => 
                    Object.values(task.completed).every(isCompleted => isCompleted === true)
                  ).length;
                  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

                  return (
                    <div
                      key={goal.id}
                      onClick={() => setCurrentGoal(goal)}
                      className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-2xl transition-all transform hover:scale-105 text-left relative cursor-pointer"
                      style={{ border: '4px solid #000', boxShadow: '8px 8px 0 rgba(0,0,0,0.3)' }}
                    >
                      {/* Delete Button - Top Right */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteGoalId(goal.id);
                        }}
                        className="absolute top-2 right-2 w-8 h-8 bg-red-600 hover:bg-red-700 text-white rounded-lg flex items-center justify-center transition-all transform hover:scale-110 z-10"
                        style={{ border: '2px solid #000' }}
                        title="Delete this goal"
                      >
                        <PixelIcon name="trash" className="w-4 h-4" />
                      </button>

                      <div className="flex items-start justify-between mb-4">
                        <PixelIcon name="target" className="w-8 h-8 text-purple-500" />
                        {goal.isPublic && (
                          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-lg text-xs" style={{ fontFamily: 'var(--font-pixel)', border: '2px solid #000' }}>
                            PUBLIC
                          </span>
                        )}
                      </div>
                      
                      <h3 className="mb-2 text-black" style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}>
                        {goal.name}
                      </h3>
                      
                      {goal.description && (
                        <p className="mb-4 text-gray-600 line-clamp-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                          {goal.description}
                        </p>
                      )}

                      {/* Progress Bar */}
                      <div className="mb-4">
                        <div className="flex justify-between items-center mb-2">
                          <span style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>Progress</span>
                          <span style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>{progressPercent}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3" style={{ border: '2px solid #000' }}>
                          <div 
                            className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full transition-all"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Partners */}
                      <div className="flex items-center gap-2 mb-3">
                        <PixelIcon name="users" className="w-4 h-4 text-gray-600" />
                        <div className="flex -space-x-2">
                          {goalPartners.slice(0, 3).map(partner => (
                            <div key={partner.id} className="bg-white rounded-full p-1" style={{ border: '2px solid #000' }}>
                              <CatDoodle variant={parseInt(partner.catIcon)} color={partner.color} size={24} />
                            </div>
                          ))}
                          {goalPartners.length > 3 && (
                            <div className="bg-gray-200 rounded-full w-8 h-8 flex items-center justify-center" style={{ border: '2px solid #000', fontFamily: 'var(--font-pixel)', fontSize: '10px' }}>
                              +{goalPartners.length - 3}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Deadline */}
                      <div className={`px-3 py-2 rounded-lg ${daysUntilDeadline < 7 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`} style={{ border: '2px solid #000' }}>
                        <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '11px' }}>
                          {daysUntilDeadline < 0 ? 'OVERDUE' : daysUntilDeadline === 0 ? 'DUE TODAY' : `${daysUntilDeadline} days left`}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {showGoalModal && (
          <GoalCreationModal
            currentUser={currentUser}
            allUsers={users}
            onClose={() => setShowGoalModal(false)}
            onCreateGoal={(goal, invitedUserIds) => {
              // Create the goal
              onCreateGoal(goal);

              // Send notifications to invited users
              if (invitedUserIds.length > 0) {
                const updatedUsers = users.map(u => {
                  if (invitedUserIds.includes(u.id)) {
                    const notification = {
                      id: `notif-${Date.now()}-${u.id}`,
                      type: 'goal-invite' as const,
                      fromUserId: currentUser.id,
                      goalId: goal.id,
                      message: `${currentUser.username} invited you to join: ${goal.name}`,
                      createdAt: new Date().toISOString(),
                      read: false,
                    };
                    return {
                      ...u,
                      notifications: [...(u.notifications || []), notification],
                    };
                  }
                  return u;
                });

                onUpdateUsers(updatedUsers);
              }

              setShowGoalModal(false);
            }}
          />
        )}

        {showBrowseGoals && (
          <BrowseGoals
            currentUser={currentUser}
            allUsers={users}
            allGoals={allGoals}
            onJoinGoal={onJoinGoal}
            onClose={() => setShowBrowseGoals(false)}
            onRefreshGoals={handleRefreshGoals}
          />
        )}

        {showUserSearch && (
          <UserSearchInvite
            currentUser={currentUser}
            allUsers={users}
            allGoals={allGoals}
            onSendInvite={handleSendInvite}
            onClose={() => setShowUserSearch(false)}
            onRefreshUsers={async () => {
              console.log('🔄 Refreshing users list...');
              setLoadingUsers(true);
              const latestUsers = await storage.getAllUsers();
              onUpdateUsers(latestUsers);
              console.log('✅ Users refreshed! Found', latestUsers.length, 'users');
              setLoadingUsers(false);
            }}
          />
        )}

        {showNotifications && (
          <NotificationCenter
            currentUser={currentUser}
            allUsers={users}
            allGoals={allGoals}
            onAcceptInvite={handleAcceptInvite}
            onDeclineInvite={handleDeclineInvite}
            onClose={() => setShowNotifications(false)}
          />
        )}

        {/* Delete Goal Confirmation */}
        {deleteGoalId && (() => {
          const goalToDelete = allGoals.find(g => g.id === deleteGoalId);
          if (!goalToDelete) return null;
          
          return (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
                <h2 className="mb-4 text-red-600" style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>⚠️ DELETE GOAL</h2>
                
                <div className="mb-6">
                  <p className="mb-4" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>
                    Are you sure you want to permanently delete this goal?
                  </p>
                  <div className="bg-red-50 rounded-xl p-4 mb-4" style={{ border: '3px solid #FCA5A5' }}>
                    <p className="text-red-800 mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
                      "{goalToDelete.name}"
                    </p>
                    <p className="text-red-700 mb-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                      This will permanently delete:
                    </p>
                    <ul className="text-red-700 list-disc list-inside space-y-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                      <li>All {goalToDelete.tasks.length} tasks in this goal</li>
                      <li>All daily checklists</li>
                      <li>All whiteboard content</li>
                      <li>All diary entries</li>
                      <li>All important topics</li>
                      <li>All history data</li>
                    </ul>
                  </div>
                  <p className="text-red-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                    ⚠️ This action cannot be undone!
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setDeleteGoalId(null)}
                    className="flex-1 px-6 py-3 bg-gray-200 hover:bg-gray-300 text-black rounded-xl transition-all transform hover:scale-105"
                    style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
                  >
                    CANCEL
                  </button>
                  <button
                    onClick={() => {
                      onDeleteGoal(deleteGoalId);
                      setDeleteGoalId(null);
                    }}
                    className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-all transform hover:scale-105"
                    style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
                  >
                    DELETE
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 relative overflow-hidden" style={{ background: '#FFFFFF' }}>
      {/* Pixel background pattern */}
      <div className="absolute inset-0 opacity-5 pointer-events-none" 
           style={{
             backgroundImage: 'repeating-linear-gradient(0deg, #000 0px, #000 2px, transparent 2px, transparent 4px), repeating-linear-gradient(90deg, #000 0px, #000 2px, transparent 2px, transparent 4px)',
             backgroundSize: '20px 20px',
             imageRendering: 'pixelated'
           }}
      />

      {/* Cleanup Migration Banner */}
      {showCleanupBanner && !hideCleanupBanner && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 max-w-2xl w-full mx-4">
          <div className="bg-gradient-to-r from-yellow-400 to-orange-400 rounded-xl p-6 shadow-2xl" 
               style={{ border: '4px solid #000', boxShadow: '8px 8px 0 rgba(0,0,0,0.3)' }}>
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                <PixelIcon name="alert" className="w-12 h-12 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-white mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}>
                  🧹 DATABASE OPTIMIZATION NEEDED
                </h3>
                <p className="text-white mb-4" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                  We've upgraded the app to fix memory issues! Click below to clean up your database (this only needs to be done once).
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={runCleanupMigration}
                    disabled={cleanupRunning}
                    className={`px-6 py-3 rounded-lg text-white flex items-center gap-2 transition-all transform hover:scale-105 ${
                      cleanupRunning ? 'bg-gray-500 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'
                    }`}
                    style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
                  >
                    {cleanupRunning ? '🧹 CLEANING...' : '✅ RUN CLEANUP NOW'}
                  </button>
                  <button
                    onClick={() => {
                      localStorage.setItem('accountabuddy_cleanup_done', 'true');
                      setHideCleanupBanner(true);
                    }}
                    className="px-6 py-3 rounded-lg bg-white hover:bg-gray-100 text-black flex items-center gap-2 transition-all transform hover:scale-105"
                    style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
                  >
                    SKIP
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Header */}
      <div className="max-w-[1800px] mx-auto mb-6 relative z-10">
        <div className="bg-white rounded-xl p-6 shadow-2xl flex items-center justify-between flex-wrap gap-4 transform hover:scale-[1.02] transition-transform" 
             style={{ 
               border: '6px solid #000',
               boxShadow: '12px 12px 0 rgba(0,0,0,0.3)'
             }}>
          <div className="flex items-center gap-4">
            <div className="transform hover:scale-110 transition-transform bg-purple-100 rounded-lg p-2" style={{ border: '4px solid #000' }}>
              <CatDoodle variant={parseInt(currentUser.catIcon)} color={currentUser.color} size={60} />
            </div>
            <div>
              <h2 className="text-black" style={{ fontFamily: 'var(--font-pixel)', fontSize: '20px' }}>{currentUser.username}</h2>
              <p className="text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>{currentGoal.name}</p>
            </div>
          </div>

          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => setCurrentGoal(null)}
              className="px-6 py-3 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white flex items-center gap-2 transition-all transform hover:scale-105"
              style={{ 
                fontFamily: 'var(--font-pixel)',
                border: '4px solid #000',
                fontSize: '14px'
              }}
            >
              <PixelIcon name="arrowleft" className="w-5 h-5" />
              MY GOALS
            </button>
            <button
              onClick={() => setActiveTab('home')}
              className={`px-6 py-3 rounded-lg flex items-center gap-2 transition-all transform hover:scale-105 ${
                activeTab === 'home' ? 'bg-black text-white' : 'bg-gray-100 hover:bg-gray-200 text-black'
              }`}
              style={{ 
                fontFamily: 'var(--font-pixel)',
                border: '4px solid #000',
                fontSize: '14px'
              }}
            >
              <PixelIcon name="users" className="w-5 h-5" />
              HOME
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-6 py-3 rounded-lg flex items-center gap-2 transition-all transform hover:scale-105 ${
                activeTab === 'history' ? 'bg-black text-white' : 'bg-gray-100 hover:bg-gray-200 text-black'
              }`}
              style={{ 
                fontFamily: 'var(--font-pixel)',
                border: '4px solid #000',
                fontSize: '14px'
              }}
            >
              <PixelIcon name="history" className="w-5 h-5" />
              HISTORY
            </button>
            <button
              onClick={() => setActiveTab('goals')}
              className={`px-6 py-3 rounded-lg flex items-center gap-2 transition-all transform hover:scale-105 ${
                activeTab === 'goals' ? 'bg-black text-white' : 'bg-gray-100 hover:bg-gray-200 text-black'
              }`}
              style={{ 
                fontFamily: 'var(--font-pixel)',
                border: '4px solid #000',
                fontSize: '14px'
              }}
            >
              <PixelIcon name="target" className="w-5 h-5" />
              ROADMAP
            </button>
            <button
              onClick={() => setShowPartnerManagement(true)}
              className="px-6 py-3 rounded-lg bg-white hover:bg-gray-100 text-black flex items-center gap-2 transition-all transform hover:scale-105"
              style={{ 
                fontFamily: 'var(--font-pixel)',
                border: '4px solid #000',
                fontSize: '14px'
              }}
            >
              <PixelIcon name="users" className="w-5 h-5" />
              PARTNERS
            </button>
            <button
              onClick={onLogout}
              className="text-red-500 hover:text-red-600 flex items-center gap-1 transition-all hover:underline"
              style={{ 
                fontFamily: 'var(--font-pixel-large)',
                fontSize: '12px'
              }}
            >
              <PixelIcon name="logout" className="w-3 h-3" />
              logout
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="text-gray-500 hover:text-black flex items-center gap-1 transition-all hover:underline"
              style={{ 
                fontFamily: 'var(--font-pixel-large)',
                fontSize: '12px'
              }}
              title="Delete account permanently"
            >
              <PixelIcon name="userminus" className="w-3 h-3" />
              delete
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-[1800px] mx-auto relative z-10 overflow-visible">
        {activeTab === 'home' && (() => {
          const participants = users.filter(u => currentGoal.participants.includes(u.id));
          
          return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 auto-rows-auto overflow-visible">
              {/* Progress Bento - Purple, 2 columns wide, 1 row */}
              <div className="lg:col-span-2 row-span-1 transform hover:scale-[1.02] transition-transform">
                <ProgressBento currentUser={currentUser} goal={currentGoal} allUsers={users} />
              </div>

              {/* Important Topics - Yellow, 2 columns wide, 1 row */}
              <div className="lg:col-span-2 row-span-1 transform hover:scale-[1.02] transition-transform">
                <ImportantTopicsBento 
                  currentUser={currentUser} 
                  goal={currentGoal} 
                  setGoal={setCurrentGoal} 
                />
              </div>

              {/* Checklist - Pink, 2 columns, 1 row */}
              <div className="lg:col-span-2 row-span-1 transform hover:scale-[1.02] transition-transform">
                <ChecklistBento 
                  currentUser={currentUser} 
                  partner={partner} 
                  goal={currentGoal} 
                  setGoal={setCurrentGoal}
                  historyData={historyData}
                  setHistoryData={setHistoryData}
                  allUsers={users}
                />
              </div>

              {/* Whiteboard - White, 4 columns, 2 rows - BIGGER */}
              <div className="lg:col-span-4 row-span-2 transform hover:scale-[1.02] transition-transform">
                <WhiteboardBento 
                  currentUser={currentUser} 
                  goal={currentGoal}
                  setGoal={setCurrentGoal}
                  historyData={historyData}
                  setHistoryData={setHistoryData}
                />
              </div>

              {/* Mood RN - Yellow/Orange, 2 columns, 1 row */}
              <div className="lg:col-span-2 row-span-1 transform hover:scale-[1.02] transition-transform">
                <MoodBento 
                  currentUser={currentUser} 
                  partner={partner}
                  goal={currentGoal}
                  historyData={historyData}
                  setHistoryData={setHistoryData}
                  setGoal={setCurrentGoal}
                />
              </div>

              {/* All Participants' Diaries - Dynamic */}
              {participants.map(participant => {
                const isCurrentUser = participant.id === currentUser.id;
                return (
                  <div key={participant.id} className="lg:col-span-2 row-span-1 transform hover:scale-[1.02] transition-transform">
                    <DiaryBento 
                      currentUser={currentUser}
                      partner={participant}
                      goal={currentGoal}
                      historyData={historyData}
                      setHistoryData={setHistoryData}
                      isPartnerDiary={!isCurrentUser}
                      setGoal={setCurrentGoal}
                    />
                  </div>
                );
              })}
            </div>
          );
        })()}

        {activeTab === 'history' && (
          <HistoryTab historyData={historyData} users={users} goal={currentGoal} />
        )}

        {activeTab === 'goals' && (
          <GoalsTab 
            goal={currentGoal} 
            users={users} 
            currentUser={currentUser}
            setGoal={setCurrentGoal}
            onLogout={onLogout}
            onDeleteAccount={() => setShowDeleteConfirm(true)}
            onShowHistory={() => setShowAllGoalsHistory(true)}
            onDeleteGoal={onDeleteGoal}
          />
        )}
      </div>

      {showPartnerManagement && (
        <PartnerManagement
          currentUser={currentUser}
          currentGoal={currentGoal}
          setCurrentGoal={setCurrentGoal}
          allUsers={users}
          onClose={() => setShowPartnerManagement(false)}
          onSendInvite={handleSendInvite}
          onUpdateUsers={onUpdateUsers}
        />
      )}

      {/* Delete Account Confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
            <h2 className="mb-4 text-red-600" style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>⚠️ DELETE ACCOUNT</h2>
            
            <div className="mb-6">
              <p className="mb-4" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>
                Are you sure you want to delete your account?
              </p>
              <div className="bg-red-50 rounded-xl p-4 mb-4" style={{ border: '3px solid #FCA5A5' }}>
                <p className="text-red-800 mb-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                  This will permanently delete:
                </p>
                <ul className="text-red-700 list-disc list-inside space-y-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                  <li>Your account ({currentUser.username})</li>
                  <li>All your goals and tasks</li>
                  <li>All your diary entries</li>
                  <li>All your whiteboard content</li>
                  <li>Partnership connections</li>
                </ul>
              </div>
              <p className="text-red-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                ⚠️ This action cannot be undone!
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 px-6 py-3 bg-gray-200 hover:bg-gray-300 text-black rounded-xl transition-all transform hover:scale-105"
                style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
              >
                CANCEL
              </button>
              <button
                onClick={confirmDeleteAccount}
                className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-all transform hover:scale-105"
                style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
              >
                DELETE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* All Goals History */}
      {showAllGoalsHistory && (
        <AllGoalsHistory
          currentUser={currentUser}
          allGoals={allGoals}
          users={users}
          onClose={() => setShowAllGoalsHistory(false)}
        />
      )}
    </div>
  );
}