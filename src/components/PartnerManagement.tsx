import { useState } from 'react';
import { User, Goal } from '../types';
import { X, UserPlus, UserMinus, Search, Mail, Send, CheckCircle } from 'lucide-react';
import CatDoodle from './CatDoodle';

interface PartnerManagementProps {
  currentUser: User;
  allUsers: User[];
  currentGoal: Goal;
  setCurrentGoal: (goal: Goal) => void;
  onClose: () => void;
  onSendInvite: (toUserId: string, goalId: string) => void;
  onUpdateUsers: (users: User[]) => void;
}

export default function PartnerManagement({ currentUser, allUsers, currentGoal, setCurrentGoal, onClose, onSendInvite, onUpdateUsers }: PartnerManagementProps) {
  const [searchInput, setSearchInput] = useState('');
  const [searchResult, setSearchResult] = useState<User | null>(null);
  const [searchError, setSearchError] = useState('');
  const [inviteSent, setInviteSent] = useState(false);

  const currentPartners = allUsers.filter(u => 
    currentGoal.participants.includes(u.id) && u.id !== currentUser.id
  );

  const handleSearch = () => {
    if (!searchInput.trim()) {
      setSearchError('Please enter a username or email');
      return;
    }

    const foundUser = allUsers.find(u => 
      (u.username.toLowerCase() === searchInput.trim().toLowerCase() ||
       u.email.toLowerCase() === searchInput.trim().toLowerCase()) &&
      u.id !== currentUser.id
    );

    if (!foundUser) {
      setSearchError('User not found. Make sure they have created an account.');
      setSearchResult(null);
      return;
    }

    if (currentGoal.participants.includes(foundUser.id)) {
      setSearchError('This user is already a partner on this goal.');
      setSearchResult(null);
      return;
    }

    setSearchError('');
    setSearchResult(foundUser);
  };

  const handleAddPartner = (userId: string) => {
    // Add partner to participants
    const updatedParticipants = [...currentGoal.participants, userId];
    
    // Add partner to all task completion tracking
    const updatedTasks = currentGoal.tasks.map(task => ({
      ...task,
      completed: {
        ...task.completed,
        [userId]: false,
      },
    }));

    setCurrentGoal({
      ...currentGoal,
      participants: updatedParticipants,
      tasks: updatedTasks,
    });

    setSearchInput('');
    setSearchResult(null);
    setSearchError('');
  };

  const handleRemovePartner = (userId: string) => {
    // Remove partner from participants
    const updatedParticipants = currentGoal.participants.filter(id => id !== userId);
    
    // Remove partner from task completion tracking
    const updatedTasks = currentGoal.tasks.map(task => {
      const { [userId]: removed, ...restCompleted } = task.completed;
      return {
        ...task,
        completed: restCompleted,
      };
    });

    setCurrentGoal({
      ...currentGoal,
      participants: updatedParticipants,
      tasks: updatedTasks,
    });
  };

  const handleSendInvite = (userId: string) => {
    onSendInvite(userId, currentGoal.id);
    setInviteSent(true);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
        <div className="flex justify-between items-center mb-6">
          <h2 style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>MANAGE PARTNERS</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors" style={{ border: '3px solid #000' }}>
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Info Box */}
        <div className="mb-8 bg-blue-50 rounded-2xl p-4" style={{ border: '3px solid #BFDBFE' }}>
          <p className="text-sm text-blue-800" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
            💡 To add a partner, they must first create an account on Goal Tracker. Then you can search for them by their username or email address.
          </p>
        </div>

        {/* Current Partners */}
        <div className="mb-8">
          <h3 className="mb-4" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>CURRENT PARTNERS ({currentPartners.length})</h3>
          
          {currentPartners.length === 0 ? (
            <div className="bg-gray-50 rounded-2xl p-6 text-center" style={{ border: '3px solid #E0E0E0' }}>
              <p className="text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>No partners yet. Add someone below!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {currentPartners.map((user) => (
                <div
                  key={user.id}
                  className="bg-white rounded-2xl p-4 flex items-center justify-between hover:shadow-md transition-all"
                  style={{ border: `4px solid ${user.color}` }}
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-purple-100 rounded-lg p-2" style={{ border: '3px solid #000' }}>
                      <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={50} />
                    </div>
                    <div>
                      <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>{user.username}</p>
                      <p className="text-sm text-gray-500 flex items-center gap-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                        <Mail className="w-3 h-3" />
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemovePartner(user.id)}
                    className="p-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-600 transition-colors"
                    style={{ border: '2px solid #000' }}
                    title="Remove partner"
                  >
                    <UserMinus className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add New Partner */}
        <div>
          <h3 className="mb-4" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>ADD NEW PARTNER</h3>
          
          <div className="mb-4">
            <label className="block mb-2 text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
              Search by username or email:
            </label>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setSearchError('');
                    setSearchResult(null);
                  }}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Enter username or email..."
                  className="w-full pl-11 pr-4 py-3 rounded-xl outline-none"
                  style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', border: '3px solid #000' }}
                />
              </div>
              <button
                onClick={handleSearch}
                className="px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-xl transition-colors"
                style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
              >
                SEARCH
              </button>
            </div>
          </div>

          {/* Search Error */}
          {searchError && (
            <div className="mb-4 bg-red-100 rounded-xl p-3" style={{ border: '3px solid #FCA5A5' }}>
              <p className="text-red-800" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                {searchError}
              </p>
            </div>
          )}

          {/* Search Result */}
          {searchResult && !inviteSent && (() => {
            // Check if user already has a pending invite
            const hasPendingInvite = searchResult.notifications?.some(n => 
              n.goalId === currentGoal.id && n.fromUserId === currentUser.id && n.type === 'goal-invite' && !n.read
            );
            
            return (
              <div className="mb-4">
                <div className="bg-green-50 rounded-2xl p-4 flex items-center justify-between" style={{ border: '4px solid #86EFAC' }}>
                  <div className="flex items-center gap-3">
                    <div className="bg-white rounded-lg p-2" style={{ border: '3px solid #000' }}>
                      <CatDoodle variant={parseInt(searchResult.catIcon)} color={searchResult.color} size={50} />
                    </div>
                    <div>
                      <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>{searchResult.username}</p>
                      <p className="text-sm text-gray-600 flex items-center gap-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                        <Mail className="w-3 h-3" />
                        {searchResult.email}
                      </p>
                      {!hasPendingInvite ? (
                        <p className="text-xs text-green-700 mt-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '11px' }}>
                          ✓ User found! Send them an invitation.
                        </p>
                      ) : (
                        <p className="text-xs text-yellow-700 mt-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '11px' }}>
                          ⏳ Invitation already sent
                        </p>
                      )}
                    </div>
                  </div>
                  {!hasPendingInvite ? (
                    <button
                      onClick={() => handleSendInvite(searchResult.id)}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white flex items-center gap-2 hover:shadow-lg transition-all transform hover:scale-105"
                      style={{ fontFamily: 'var(--font-pixel)', border: '4px solid #000', fontSize: '14px' }}
                    >
                      <Send className="w-5 h-5" />
                      SEND INVITE
                    </button>
                  ) : (
                    <div className="px-6 py-3 rounded-xl bg-yellow-100 text-yellow-800 flex items-center gap-2" style={{ fontFamily: 'var(--font-pixel)', border: '4px solid #000', fontSize: '14px' }}>
                      <CheckCircle className="w-5 h-5" />
                      INVITED
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Invite Sent Success */}
          {inviteSent && (
            <div className="mb-4 bg-green-100 rounded-xl p-4" style={{ border: '3px solid #86EFAC' }}>
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-5 h-5 text-green-700" />
                <p className="text-green-800" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
                  INVITATION SENT!
                </p>
              </div>
              <p className="text-green-700" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                {searchResult?.username} will receive a notification to join this goal. They'll be added once they accept!
              </p>
              <button
                onClick={() => {
                  setInviteSent(false);
                  setSearchResult(null);
                  setSearchInput('');
                }}
                className="mt-3 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl transition-all"
                style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
              >
                INVITE ANOTHER
              </button>
            </div>
          )}

          {/* Helper Text */}
          <div className="bg-yellow-50 rounded-2xl p-4" style={{ border: '3px solid #FDE68A' }}>
            <p className="text-sm text-yellow-800 mb-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
              <strong>How to invite a partner:</strong>
            </p>
            <ol className="text-sm text-yellow-700 list-decimal list-inside space-y-1 ml-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
              <li>Share this app with your friend</li>
              <li>Have them create an account</li>
              <li>Search for them using their username or email</li>
              <li>Add them as your accountability partner!</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}