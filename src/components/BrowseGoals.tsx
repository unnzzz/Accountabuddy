import { useState } from 'react';
import { User, Goal } from '../types';
import { X, Search, UserPlus, Calendar, Users, Target, CheckCircle, RefreshCw } from 'lucide-react';
import CatDoodle from './CatDoodle';

interface BrowseGoalsProps {
  currentUser: User;
  allUsers: User[];
  allGoals: Goal[];
  onJoinGoal: (goal: Goal) => void;
  onClose: () => void;
  onRefreshGoals?: () => Promise<void>;
}

export default function BrowseGoals({ currentUser, allUsers, allGoals, onJoinGoal, onClose, onRefreshGoals }: BrowseGoalsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filter public goals that user is not already part of
  const availableGoals = allGoals.filter(goal => 
    goal.isPublic && 
    !goal.participants.includes(currentUser.id)
  );

  // Filter by search query
  const filteredGoals = availableGoals.filter(goal =>
    goal.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleJoinGoal = (goal: Goal) => {
    // Add current user to participants
    const updatedGoal: Goal = {
      ...goal,
      participants: [...goal.participants, currentUser.id],
      tasks: goal.tasks.map(task => ({
        ...task,
        completed: {
          ...task.completed,
          [currentUser.id]: false,
        },
      })),
    };

    onJoinGoal(updatedGoal);
    onClose();
  };

  const getGoalCreator = (creatorId: string) => {
    return allUsers.find(u => u.id === creatorId);
  };

  const getParticipantCount = (goal: Goal) => {
    return goal.participants.length;
  };

  const getDaysRemaining = (deadline: string) => {
    const now = new Date();
    const deadlineDate = new Date(deadline);
    const diffTime = deadlineDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const handleRefreshGoals = async () => {
    if (onRefreshGoals) {
      setIsRefreshing(true);
      await onRefreshGoals();
      setIsRefreshing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl p-8 max-w-5xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 style={{ fontFamily: 'var(--font-pixel)', fontSize: '24px' }}>BROWSE GOALS</h2>
            <p className="text-gray-600 mt-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
              Join a public goal and collaborate with others!
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors" style={{ border: '3px solid #000' }}>
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search goals by name..."
              className="w-full pl-12 pr-4 py-4 rounded-xl outline-none"
              style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', border: '3px solid #000' }}
            />
          </div>
        </div>

        {/* Info Box */}
        {availableGoals.length === 0 && (
          <div className="mb-6 bg-yellow-50 rounded-2xl p-6 text-center" style={{ border: '3px solid #FDE68A' }}>
            <Target className="w-16 h-16 mx-auto mb-4 text-yellow-600" />
            <p className="text-yellow-800 mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}>
              NO PUBLIC GOALS AVAILABLE
            </p>
            <p className="text-sm text-yellow-700" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
              Be the first to create a public goal that others can join!
            </p>
          </div>
        )}

        {/* Goals Grid */}
        {filteredGoals.length === 0 && searchQuery && availableGoals.length > 0 && (
          <div className="bg-gray-50 rounded-2xl p-6 text-center" style={{ border: '3px solid #E0E0E0' }}>
            <p className="text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
              No goals match your search. Try a different keyword.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGoals.map((goal) => {
            const creator = getGoalCreator(goal.createdBy);
            const daysRemaining = getDaysRemaining(goal.deadline);
            const completedTasks = goal.tasks.filter(task => 
              Object.values(task.completed).some(c => c)
            ).length;
            const totalTasks = goal.tasks.length;

            return (
              <div
                key={goal.id}
                className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 hover:shadow-xl transition-all transform hover:scale-105"
                style={{ border: '4px solid #000' }}
              >
                {/* Goal Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>
                      {goal.name}
                    </h3>
                    {creator && (
                      <div className="flex items-center gap-2 mb-3">
                        <CatDoodle variant={parseInt(creator.catIcon)} color={creator.color} size={30} />
                        <div>
                          <p className="text-xs text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '10px' }}>
                            Created by
                          </p>
                          <p className="text-sm" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                            {creator.username}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Goal Stats */}
                <div className="space-y-3 mb-4">
                  <div className="flex items-center gap-2 text-gray-700">
                    <Calendar className="w-4 h-4" />
                    <span style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                      {daysRemaining > 0 ? `${daysRemaining} days left` : 'Deadline passed'}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-gray-700">
                    <Users className="w-4 h-4" />
                    <span style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                      {getParticipantCount(goal)} {getParticipantCount(goal) === 1 ? 'participant' : 'participants'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-gray-700">
                    <CheckCircle className="w-4 h-4" />
                    <span style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                      {completedTasks}/{totalTasks} tasks in progress
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden" style={{ border: '2px solid #000' }}>
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all"
                      style={{ width: `${totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0}%` }}
                    />
                  </div>
                </div>

                {/* Join Button */}
                <button
                  onClick={() => handleJoinGoal(goal)}
                  className="w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:shadow-lg transition-all flex items-center justify-center gap-2"
                  style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
                >
                  <UserPlus className="w-4 h-4" />
                  JOIN GOAL
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom Info */}
        {filteredGoals.length > 0 && (
          <div className="mt-6 bg-blue-50 rounded-2xl p-4" style={{ border: '3px solid #BFDBFE' }}>
            <p className="text-sm text-blue-800" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
              💡 When you join a goal, you'll become an accountability partner and can track tasks, add diary entries, and collaborate with other participants!
            </p>
          </div>
        )}

        {/* Refresh Button */}
        {onRefreshGoals && (
          <div className="mt-6 text-center">
            <button
              onClick={handleRefreshGoals}
              className="inline-flex items-center gap-2 py-3 px-6 bg-yellow-400 hover:bg-yellow-500 rounded-xl transition-colors"
              style={{ border: '3px solid #000', fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}
              disabled={isRefreshing}
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh Goals'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}