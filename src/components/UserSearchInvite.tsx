import { useState } from 'react';
import { User, Goal } from '../types';
import { Search, UserPlus, X, Send, Target, RefreshCw } from 'lucide-react';
import CatDoodle from './CatDoodle';

interface UserSearchInviteProps {
  currentUser: User;
  allUsers: User[];
  allGoals: Goal[];
  onSendInvite: (toUserId: string, goalId: string) => void;
  onClose: () => void;
  onRefreshUsers?: () => Promise<void>;
}

export default function UserSearchInvite({ currentUser, allUsers, allGoals, onSendInvite, onClose, onRefreshUsers }: UserSearchInviteProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedGoalId, setSelectedGoalId] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Get goals where current user is a participant
  const myGoals = allGoals.filter(goal => goal.participants.includes(currentUser.id));

  const filteredUsers = allUsers.filter(user => 
    user.id !== currentUser.id && 
    user.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSendInvite = () => {
    if (selectedUser && selectedGoalId) {
      onSendInvite(selectedUser.id, selectedGoalId);
      setSelectedUser(null);
      setSearchQuery('');
      setSelectedGoalId('');
    }
  };

  const handleRefreshUsers = async () => {
    if (onRefreshUsers) {
      setIsRefreshing(true);
      await onRefreshUsers();
      setIsRefreshing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <h2 style={{ fontFamily: 'var(--font-pixel)', fontSize: '20px' }}>FIND TEAMMATES</h2>
            {onRefreshUsers && (
              <button
                onClick={handleRefreshUsers}
                className="p-2 hover:bg-yellow-100 rounded-xl transition-colors"
                style={{ border: '2px solid #000' }}
                disabled={isRefreshing}
                title="Refresh user list"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl">
            <X className="w-6 h-6" />
          </button>
        </div>

        {myGoals.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
              Please create a goal first to invite teammates!
            </p>
          </div>
        ) : (
          <>
            {/* Goal Selection */}
            <div className="mb-6">
              <label className="block mb-2 flex items-center gap-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
                <Target className="w-4 h-4" />
                SELECT GOAL
              </label>
              <select
                value={selectedGoalId}
                onChange={(e) => setSelectedGoalId(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-purple-500 outline-none"
                style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', border: '3px solid #000' }}
              >
                <option value="">Choose a goal...</option>
                {myGoals.map(goal => (
                  <option key={goal.id} value={goal.id}>
                    {goal.name} ({goal.participants.length}/5 members)
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div className="relative mb-6">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by username..."
                className="w-full pl-12 pr-4 py-4 rounded-xl border-2 border-gray-300 focus:border-purple-500 outline-none"
                style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', border: '3px solid #000' }}
              />
            </div>

            {/* Search Results */}
            {searchQuery && selectedGoalId && (() => {
              const selectedGoal = myGoals.find(g => g.id === selectedGoalId);
              
              return (
                <div className="mb-6 max-h-64 overflow-y-auto space-y-2">
                  {filteredUsers.length === 0 ? (
                    <div className="text-center py-4">
                      <p className="text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                        No users found with username "{searchQuery}"
                      </p>
                    </div>
                  ) : (
                    filteredUsers.map(user => {
                      const alreadyInGoal = selectedGoal?.participants.includes(user.id);
                      const hasNotification = user.notifications?.some(n => 
                        n.goalId === selectedGoalId && n.fromUserId === currentUser.id && n.type === 'goal-invite'
                      );
                      const goalIsFull = selectedGoal && selectedGoal.participants.length >= 5;
                      
                      return (
                        <div
                          key={user.id}
                          className={`p-4 rounded-xl border-2 ${
                            selectedUser?.id === user.id ? 'border-purple-500 bg-purple-50' : 'border-gray-200 bg-white'
                          } hover:shadow-md transition-all cursor-pointer`}
                          style={{ border: '3px solid #000' }}
                          onClick={() => !alreadyInGoal && !hasNotification && !goalIsFull && setSelectedUser(user)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={32} />
                              <div>
                                <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>{user.username}</p>
                                <p className="text-xs text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)' }}>{user.email}</p>
                              </div>
                            </div>
                            {alreadyInGoal ? (
                              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-xs" style={{ fontFamily: 'var(--font-pixel-large)', border: '2px solid #000' }}>
                                IN GOAL
                              </span>
                            ) : hasNotification ? (
                              <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-lg text-xs" style={{ fontFamily: 'var(--font-pixel-large)', border: '2px solid #000' }}>
                                INVITED
                              </span>
                            ) : goalIsFull ? (
                              <span className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-xs" style={{ fontFamily: 'var(--font-pixel-large)', border: '2px solid #000' }}>
                                FULL
                              </span>
                            ) : (
                              <UserPlus className="w-5 h-5 text-purple-600" />
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })()}

            {/* Selected User & Send Invite */}
            {selectedUser && selectedGoalId && (() => {
              const selectedGoal = myGoals.find(g => g.id === selectedGoalId);
              return (
                <div className="bg-gradient-to-r from-purple-100 to-pink-100 p-4 rounded-xl mb-4" style={{ border: '3px solid #000' }}>
                  <div className="flex items-center gap-3 mb-3">
                    <CatDoodle variant={parseInt(selectedUser.catIcon)} color={selectedUser.color} size={40} />
                    <div>
                      <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>{selectedUser.username}</p>
                      <p className="text-xs text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                        Will be invited to: {selectedGoal?.name}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleSendInvite}
                    className="w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:shadow-lg transition-all transform hover:scale-105 flex items-center justify-center gap-2"
                    style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
                  >
                    <Send className="w-5 h-5" />
                    SEND INVITE
                  </button>
                </div>
              );
            })()}

            {!searchQuery && !selectedGoalId && (
              <div className="text-center py-8">
                <Target className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                  Select a goal first, then search for users
                </p>
              </div>
            )}

            {selectedGoalId && !searchQuery && (
              <div className="text-center py-8">
                <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                  Start typing to search for users
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}