import { useState, useEffect } from 'react';
import LandingPage from './components/LandingPage';
import SignupPage from './components/SignupPage';
import LoginPage from './components/LoginPage';
import HomePage from './components/HomePage';
import { User, Goal } from './types';
import * as storage from './utils/storage';
import { projectId, publicAnonKey } from './utils/supabase/info';

type ViewType = 'landing' | 'signup' | 'login' | 'home';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('landing');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [currentGoal, setCurrentGoal] = useState<Goal | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [historyData, setHistoryData] = useState({
    diaries: [],
    whiteboards: [],
    taskCompletions: []
  });
  const [loading, setLoading] = useState(true);
  const [showCleanupBanner, setShowCleanupBanner] = useState(false);
  const [cleanupRunning, setCleanupRunning] = useState(false);

  // Check if cleanup is needed
  useEffect(() => {
    const cleanupDone = localStorage.getItem('accountabuddy_cleanup_done');
    if (!cleanupDone) {
      setShowCleanupBanner(true);
      console.log('🧹 Cleanup banner shown - database optimization needed');
    } else {
      console.log('✅ Cleanup already completed');
    }
  }, []);

  // Cleanup old canvasDrawings from all goals
  const runCleanupMigration = async () => {
    try {
      setCleanupRunning(true);
      console.log('🧹 Running cleanup migration...');
      
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-d4b588e8/cleanup-goals`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`,
          },
        }
      );
      
      const data = await response.json();
      
      if (response.ok) {
        console.log('✅ Cleanup complete:', data);
        alert(`✅ Database cleaned!\n\n${data.cleaned} goals were optimized.\nSaved ${data.savedKB}KB of space.`);
        localStorage.setItem('accountabuddy_cleanup_done', 'true');
        setShowCleanupBanner(false);
        
        // Reload goals to get clean data
        const allGoals = await storage.getAllGoals();
        setGoals(allGoals);
      } else {
        throw new Error(data.error || 'Cleanup failed');
      }
    } catch (error) {
      console.error('❌ Cleanup failed:', error);
      alert('Cleanup failed: ' + error.message);
    } finally {
      setCleanupRunning(false);
    }
  };

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      try {
        console.log('🌍 Loading ACCOUNTA-BUDDY (Cloud Mode)...');
        
        // Check for existing session
        const storedUser = localStorage.getItem('accountabuddy_currentUser');
        if (storedUser) {
          try {
            const currentUser = JSON.parse(storedUser);
            // Verify this user exists in the cloud database (only fetch users, not goals)
            const users = await storage.getAllUsers();
            const userExists = users.some(u => u.id === currentUser.id);
            
            if (!userExists) {
              console.log('⚠️ User session not found in cloud - please log in again');
              localStorage.removeItem('accountabuddy_currentUser');
              setCurrentUser(null);
              setCurrentView('landing');
            } else {
              console.log('✅ Session restored for user:', currentUser.username);
              setCurrentUser(currentUser);
              setUsers(users);
              
              // Check if there's a current goal to restore
              const storedGoalId = localStorage.getItem('accountabuddy_currentGoal');
              
              // Fetch all goals from cloud
              const allGoals = await storage.getAllGoals();
              
              if (storedGoalId) {
                // Restore the specific goal if it exists
                const goal = allGoals.find(g => g.id === storedGoalId);
                if (goal) {
                  setCurrentGoal(goal);
                  setGoals(allGoals); // Load all goals, not just current one
                  console.log('✅ Current goal restored:', goal.name);
                } else {
                  // Goal not found, load all goals anyway
                  setGoals(allGoals);
                  console.log('⚠️ Stored goal not found, loaded all goals instead');
                }
              } else {
                // No current goal, load all goals for selection screen
                setGoals(allGoals);
                console.log('✅ Loaded all goals for selection:', allGoals.length, 'goals');
              }
              
              setCurrentView('home');
            }
          } catch (err) {
            console.error('Error verifying user session:', err);
            // Clear invalid session
            localStorage.removeItem('accountabuddy_currentUser');
            setCurrentUser(null);
            setCurrentView('landing');
          }
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Save current user to localStorage for session persistence
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('accountabuddy_currentUser', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('accountabuddy_currentUser');
    }
  }, [currentUser]);

  // Save current goal to localStorage for session persistence
  useEffect(() => {
    if (currentGoal) {
      localStorage.setItem('accountabuddy_currentGoal', currentGoal.id);
    } else {
      localStorage.removeItem('accountabuddy_currentGoal');
    }
  }, [currentGoal]);

  const handleSignup = async (user: User) => {
    try {
      const newUser = await storage.signup({
        username: user.username,
        email: user.email,
        password: user.password,
        catIcon: user.catIcon,
        color: user.color
      });
      setUsers(prev => [...prev, newUser]);
      setCurrentUser(newUser);
      setCurrentView('home');
    } catch (error) {
      console.error('Signup error:', error);
      alert(error.message || 'Signup failed');
    }
  };

  const handleLogin = async (email: string, password: string) => {
    try {
      const user = await storage.login(email, password);
      setCurrentUser(user);
      setCurrentView('home');
      
      // Refresh all data after login
      const [allUsers, allGoals] = await Promise.all([
        storage.getAllUsers(),
        storage.getAllGoals()
      ]);
      setUsers(allUsers);
      setGoals(allGoals);
    } catch (error) {
      console.error('Login error:', error);
      alert(error.message || 'Login failed');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentGoal(null);
    setCurrentView('landing');
  };

  const handleDeleteAccount = async (userId: string) => {
    try {
      await storage.deleteUser(userId);
      
      // Refresh data from server
      const [allUsers, allGoals] = await Promise.all([
        storage.getAllUsers(),
        storage.getAllGoals()
      ]);
      
      setUsers(allUsers);
      setGoals(allGoals);
      
      // Log out the user and redirect to landing
      setCurrentUser(null);
      setCurrentGoal(null);
      setCurrentView('landing');
    } catch (error) {
      console.error('Delete account error:', error);
      alert(error.message || 'Failed to delete account');
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    try {
      await storage.deleteGoal(goalId);
      
      // Refresh goals from server
      const allGoals = await storage.getAllGoals();
      setGoals(allGoals);
      
      // If the deleted goal was the current goal, clear it
      if (currentGoal?.id === goalId) {
        setCurrentGoal(null);
      }
      
      console.log('✅ Goal deleted successfully');
    } catch (error) {
      console.error('Delete goal error:', error);
      alert(error.message || 'Failed to delete goal');
    }
  };

  const handleCreateGoal = async (goal: Goal) => {
    try {
      await storage.createGoal(goal);
      setCurrentGoal(goal);
      setGoals(prev => [...prev, goal]);
    } catch (error) {
      console.error('Create goal error:', error);
      alert(error.message || 'Failed to create goal');
    }
  };

  const handleJoinGoal = async (goal: Goal) => {
    try {
      await storage.updateGoal(goal);
      setCurrentGoal(goal);
      setGoals(goals.map(g => (g.id === goal.id ? goal : g)));
    } catch (error) {
      console.error('Join goal error:', error);
      alert(error.message || 'Failed to join goal');
    }
  };

  const handleUpdateGoal = async (goal: Goal) => {
    try {
      await storage.updateGoal(goal);
      setGoals(goals.map(g => (g.id === goal.id ? goal : g)));
    } catch (error) {
      console.error('Update goal error:', error);
      alert(error.message || 'Failed to update goal');
    }
  };

  const handleUpdateUser = async (user: User) => {
    try {
      await storage.updateUser(user);
      setCurrentUser(user);
      setUsers(users.map(u => (u.id === user.id ? user : u)));
    } catch (error) {
      console.error('Update user error:', error);
      alert(error.message || 'Failed to update user');
    }
  };

  const handleUpdateUsers = async (updatedUsers: User[]) => {
    try {
      console.log('💾 handleUpdateUsers called - saving', updatedUsers.length, 'users to database...');
      // Update all users on the server
      await Promise.all(updatedUsers.map(u => storage.updateUser(u)));
      setUsers(updatedUsers);
      
      // Also update current user if they're in the list
      const newCurrentUser = updatedUsers.find(u => u.id === currentUser?.id);
      if (newCurrentUser) {
        setCurrentUser(newCurrentUser);
      }
      console.log('✅ All users successfully saved to database!');
    } catch (error) {
      console.error('❌ Update users error:', error);
      alert(error.message || 'Failed to update users');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FFFFFF' }}>
        <div className="text-center">
          <div className="animate-pulse mb-4">
            <div className="w-32 h-32 bg-purple-500 rounded-lg mx-auto mb-4" style={{ border: '6px solid #000' }}></div>
          </div>
          <h2 style={{ fontFamily: 'var(--font-pixel)', fontSize: '24px' }}>Loading...</h2>
          <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }} className="text-gray-600">
            Getting your data ready!
          </p>
        </div>
      </div>
    );
  }

  // Render views based on currentView
  if (currentView === 'landing') {
    return (
      <>
        <LandingPage
          onSignup={() => setCurrentView('signup')}
          onLogin={async () => {
            // Load users before showing login page
            try {
              console.log('🔍 Loading users for login page...');
              const allUsers = await storage.getAllUsers();
              console.log('✅ Loaded users:', allUsers.length, 'users found');
              if (allUsers.length > 0) {
                console.log('   First user example:', allUsers[0].username);
              }
              setUsers(allUsers);
            } catch (error) {
              console.error('❌ Error loading users:', error);
              alert('Failed to load users. Please try again.');
            }
            setCurrentView('login');
          }}
        />
      </>
    );
  }

  if (currentView === 'signup') {
    return (
      <>
        <SignupPage
          onSignup={handleSignup}
          existingUsers={users}
          onClearAll={() => {
            // No longer using localStorage, so this is a no-op
            // Could implement a server-side data wipe if needed
            console.log('Clear all data not implemented for Supabase');
          }}
          onBack={() => setCurrentView('landing')}
        />
      </>
    );
  }

  if (currentView === 'login') {
    return (
      <>
        <LoginPage
          onLogin={handleLogin}
          existingUsers={users}
          onBack={async () => {
            // Load users when going back to landing
            try {
              const allUsers = await storage.getAllUsers();
              setUsers(allUsers);
            } catch (error) {
              console.error('Error loading users:', error);
            }
            setCurrentView('landing');
          }}
        />
      </>
    );
  }

  // currentView === 'home'
  return (
    <HomePage 
      currentUser={currentUser!}
      users={users}
      allGoals={goals}
      currentGoal={currentGoal}
      onCreateGoal={handleCreateGoal}
      onJoinGoal={handleJoinGoal}
      setCurrentGoal={(goal) => {
        setCurrentGoal(goal);
        if (goal) handleUpdateGoal(goal);
      }}
      onSwitchUser={(userId) => {
        const user = users.find(u => u.id === userId);
        if (user) handleLogin(user.email, user.password);
      }}
      onLogout={handleLogout}
      onUpdateUser={handleUpdateUser}
      onUpdateUsers={handleUpdateUsers}
      onDeleteAccount={handleDeleteAccount}
      onDeleteGoal={handleDeleteGoal}
      onUpdateGoals={setGoals}
      showCleanupBanner={showCleanupBanner}
      runCleanupMigration={runCleanupMigration}
      cleanupRunning={cleanupRunning}
    />
  );
}