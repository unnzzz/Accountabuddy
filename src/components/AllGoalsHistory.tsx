import { User, Goal, HistoryData } from '../types';
import { X, CheckCircle2, MessageSquare, Palette, Calendar } from 'lucide-react';
import CatDoodle from './CatDoodle';

interface AllGoalsHistoryProps {
  currentUser: User;
  allGoals: Goal[];
  users: User[];
  onClose: () => void;
}

export default function AllGoalsHistory({ currentUser, allGoals, users, onClose }: AllGoalsHistoryProps) {
  // Get all goals the current user is part of
  const myGoals = allGoals.filter(goal => 
    goal.participants.includes(currentUser.id)
  );

  // Get all history data from localStorage
  const historyDataStr = localStorage.getItem('goalTrackerHistory');
  const historyData: HistoryData = historyDataStr ? JSON.parse(historyDataStr) : {
    diaries: [],
    whiteboards: [],
    taskCompletions: []
  };

  const getUserById = (userId: string) => users.find(u => u.id === userId);
  const getGoalById = (goalId: string) => myGoals.find(g => g.id === goalId);

  // Combine all activities
  const allActivities = [
    ...historyData.diaries.map(d => ({
      type: 'diary' as const,
      timestamp: new Date(d.timestamp).getTime(),
      userId: d.userId,
      goalId: d.goalId,
      data: d
    })),
    ...historyData.whiteboards.flatMap(wb => 
      wb.entries.map(entry => ({
        type: 'whiteboard' as const,
        timestamp: new Date(entry.timestamp).getTime(),
        userId: entry.userId,
        goalId: wb.goalId,
        data: entry
      }))
    ),
    ...historyData.taskCompletions.map(tc => ({
      type: 'task' as const,
      timestamp: new Date(tc.timestamp).getTime(),
      userId: tc.userId,
      goalId: tc.goalId,
      data: tc
    }))
  ]
    .filter(activity => {
      // Only show activities from goals the user is part of
      return myGoals.some(g => g.id === activity.goalId);
    })
    .sort((a, b) => b.timestamp - a.timestamp);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - timestamp;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      if (hours === 0) {
        const minutes = Math.floor(diff / (1000 * 60));
        return minutes <= 1 ? 'Just now' : `${minutes}m ago`;
      }
      return `${hours}h ago`;
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return `${days}d ago`;
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 overflow-auto">
      <div className="bg-white rounded-3xl p-8 max-w-4xl w-full max-h-[90vh] overflow-auto shadow-2xl" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
        <div className="flex justify-between items-center mb-6 sticky top-0 bg-white z-10 pb-4">
          <h2 style={{ fontFamily: 'var(--font-pixel)', fontSize: '24px' }}>ALL GOALS HISTORY</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl">
            <X className="w-6 h-6" />
          </button>
        </div>

        {allActivities.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>
              No activity yet! Start working on your goals to see history.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {allActivities.map((activity, index) => {
              const user = getUserById(activity.userId);
              const goal = getGoalById(activity.goalId);

              return (
                <div 
                  key={`${activity.type}-${index}`}
                  className="bg-white rounded-2xl p-4 border-3 hover:shadow-lg transition-all"
                  style={{ border: '3px solid #000' }}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      {user && <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={48} />}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                          {user?.username}
                        </p>
                        <span className="text-gray-400">•</span>
                        <p className="text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                          {formatDate(activity.timestamp)}
                        </p>
                      </div>

                      {goal && (
                        <div className="mb-2">
                          <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-lg" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '10px', border: '2px solid #000' }}>
                            {goal.name}
                          </span>
                        </div>
                      )}

                      {activity.type === 'diary' && (
                        <div className="bg-pink-50 rounded-xl p-3 border-2 border-pink-200">
                          <div className="flex items-center gap-2 mb-2">
                            <MessageSquare className="w-4 h-4 text-pink-600" />
                            <span className="text-pink-800" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
                              DIARY ENTRY
                            </span>
                          </div>
                          <p className="text-gray-700" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '13px' }}>
                            {activity.data.content}
                          </p>
                        </div>
                      )}

                      {activity.type === 'whiteboard' && (
                        <div className="bg-blue-50 rounded-xl p-3 border-2 border-blue-200">
                          <div className="flex items-center gap-2 mb-2">
                            <Palette className="w-4 h-4 text-blue-600" />
                            <span className="text-blue-800" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
                              WHITEBOARD
                            </span>
                          </div>
                          {activity.data.type === 'sticky' ? (
                            <div 
                              className="inline-block px-3 py-2 rounded-lg transform -rotate-1"
                              style={{ 
                                backgroundColor: activity.data.color,
                                fontFamily: 'var(--font-pixel-large)',
                                fontSize: '12px',
                                border: '2px solid #000'
                              }}
                            >
                              {activity.data.text}
                            </div>
                          ) : (
                            <p className="text-gray-700" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                              Added a drawing
                            </p>
                          )}
                        </div>
                      )}

                      {activity.type === 'task' && (
                        <div className="bg-green-50 rounded-xl p-3 border-2 border-green-200">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                            <span className="text-green-800" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
                              TASK {activity.data.completed ? 'COMPLETED' : 'UNCHECKED'}
                            </span>
                          </div>
                          <p className="text-gray-700" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '13px' }}>
                            {activity.data.taskName} (Day {activity.data.day})
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}