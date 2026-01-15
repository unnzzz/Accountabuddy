import { User, Goal, Notification as NotificationType } from '../types';
import { Bell, Check, X, UserPlus } from 'lucide-react';
import CatDoodle from './CatDoodle';

interface NotificationCenterProps {
  currentUser: User;
  allUsers: User[];
  allGoals: Goal[];
  onAcceptInvite: (notificationId: string, goalId: string) => void;
  onDeclineInvite: (notificationId: string) => void;
  onClose: () => void;
}

export default function NotificationCenter({ currentUser, allUsers, allGoals, onAcceptInvite, onDeclineInvite, onClose }: NotificationCenterProps) {
  const notifications = currentUser.notifications || [];
  const unreadCount = notifications.filter(n => !n.read).length;

  const getUserById = (id: string) => allUsers.find(u => u.id === id);
  const getGoalById = (id: string) => allGoals.find(g => g.id === id);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl p-8 max-w-2xl w-full max-h-[80vh] overflow-y-auto shadow-2xl" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <Bell className="w-6 h-6 text-purple-600" />
            <h2 style={{ fontFamily: 'var(--font-pixel)', fontSize: '20px' }}>NOTIFICATIONS</h2>
            {unreadCount > 0 && (
              <span className="px-3 py-1 bg-red-500 text-white rounded-full text-xs" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                {unreadCount}
              </span>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl">
            <X className="w-6 h-6" />
          </button>
        </div>

        {notifications.length === 0 ? (
          <div className="text-center py-12">
            <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
              No notifications yet
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map(notification => {
              const fromUser = getUserById(notification.fromUserId);
              const goal = notification.goalId ? getGoalById(notification.goalId) : null;
              
              return (
                <div
                  key={notification.id}
                  className={`p-4 rounded-xl border-2 ${
                    notification.read ? 'bg-gray-50 border-gray-200' : 'bg-gradient-to-r from-purple-50 to-pink-50 border-purple-300'
                  }`}
                  style={{ border: '3px solid #000' }}
                >
                  <div className="flex items-start gap-3">
                    {fromUser && (
                      <CatDoodle variant={parseInt(fromUser.catIcon)} color={fromUser.color} size={40} />
                    )}
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                            <span className="font-bold">{fromUser?.username}</span> invited you to join
                          </p>
                          {goal && (
                            <p className="text-purple-600 mt-1" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
                              🎯 {goal.name}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                          {new Date(notification.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <p className="text-sm text-gray-600 mb-3" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                        {notification.message}
                      </p>

                      {notification.type === 'goal-invite' && notification.goalId && !notification.read && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => onAcceptInvite(notification.id, notification.goalId!)}
                            className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-all flex items-center gap-2"
                            style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
                          >
                            <Check className="w-4 h-4" />
                            ACCEPT
                          </button>
                          <button
                            onClick={() => onDeclineInvite(notification.id)}
                            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-all flex items-center gap-2"
                            style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
                          >
                            <X className="w-4 h-4" />
                            DECLINE
                          </button>
                        </div>
                      )}

                      {notification.read && (
                        <p className="text-xs text-green-600" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                          ✓ Processed
                        </p>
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
