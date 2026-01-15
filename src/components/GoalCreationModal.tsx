import { useState } from 'react';
import { User, Goal, Task } from '../types';
import { X, Sparkles, Calendar, Users, Search, Send, CheckCircle } from 'lucide-react';
import CatDoodle from './CatDoodle';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface GoalCreationModalProps {
  currentUser: User;
  allUsers: User[];
  onClose: () => void;
  onCreateGoal: (goal: Goal, invitedUserIds: string[]) => void;
}

export default function GoalCreationModal({ currentUser, allUsers, onClose, onCreateGoal }: GoalCreationModalProps) {
  const [goalName, setGoalName] = useState('');
  const [deadline, setDeadline] = useState('');
  const [invitedUserIds, setInvitedUserIds] = useState<string[]>([]);
  const [isPublic, setIsPublic] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Filter users based on search query
  const filteredUsers = allUsers.filter(u => 
    u.id !== currentUser.id && 
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) &&
    !invitedUserIds.includes(u.id)
  );

  // Get invited users
  const invitedUsers = allUsers.filter(u => invitedUserIds.includes(u.id));

  const handleInviteUser = (userId: string) => {
    if (invitedUserIds.length < 4 && !invitedUserIds.includes(userId)) {
      setInvitedUserIds([...invitedUserIds, userId]);
      setSearchQuery('');
    }
  };

  const handleRemoveInvite = (userId: string) => {
    setInvitedUserIds(invitedUserIds.filter(id => id !== userId));
  };

  const handleSubmit = async () => {
    if (!goalName.trim() || !deadline) return;
    
    setIsGenerating(true);
    
    try {
      console.log('🤖 Calling Gemini AI for task breakdown...');
      
      // Call the real AI endpoint
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-d4b588e8/generate-tasks`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`
          },
          body: JSON.stringify({
            goalName,
            deadline
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate tasks');
      }

      const responseData = await response.json();
      const { tasks: aiTasks, source, warning } = responseData;
      
      if (source === 'fallback') {
        console.log('⚠️ Using fallback task generator');
        console.log('💡', warning);
      } else {
        console.log('✅ AI generated', aiTasks.length, 'tasks!');
      }

      // Convert AI tasks to our Task format
      const tasks: Task[] = aiTasks.map((aiTask: any, index: number) => {
        const completedObj: { [key: string]: boolean } = {
          [currentUser.id]: false,
        };
        
        return {
          id: `task-${Date.now()}-${index}`,
          name: aiTask.name,
          description: aiTask.description,
          link: aiTask.link || '',
          day: aiTask.day,
          taskType: aiTask.taskType, // 'learning' or 'practice'
          completed: completedObj,
        };
      });
      
      // Create the goal with AI-generated tasks
      const newGoal: Goal = {
        id: Date.now().toString(),
        name: goalName,
        createdBy: currentUser.id,
        createdAt: new Date().toISOString(),
        deadline: deadline,
        participants: [currentUser.id],
        tasks: tasks,
        currentDay: 1,
        importantTopics: [],
        isPublic: isPublic,
        whiteboardEntries: [],
        canvasDrawings: {},
      };

      onCreateGoal(newGoal, invitedUserIds);
      setIsGenerating(false);
    } catch (error) {
      console.error('❌ AI task generation failed:', error);
      
      let errorMessage = error.message;
      
      // Provide specific help for common errors
      if (errorMessage.includes('PERMISSION_DENIED') || errorMessage.includes('SERVICE_DISABLED')) {
        errorMessage = `🔑 API Setup Required!\n\nThe Gemini API needs to be enabled. Please:\n\n1. Visit: https://aistudio.google.com/app/apikey\n2. Create a NEW API key (this automatically enables the API)\n3. Replace the old API key with the new one\n4. Try creating your goal again\n\nNote: API keys from Google Cloud Console need manual API activation, but API keys from AI Studio work immediately!`;
      } else if (errorMessage.includes('API key not valid')) {
        errorMessage = `🔑 Invalid API Key!\n\nPlease get a new API key from:\nhttps://aistudio.google.com/app/apikey`;
      }
      
      alert(errorMessage);
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
        <div className="flex justify-between items-center mb-6">
          <h2 style={{ fontFamily: 'var(--font-pixel)', fontSize: '20px' }}>CREATE GOAL 🎯</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors" style={{ border: '3px solid #000' }}>
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>GOAL NAME</label>
              <input
                type="text"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="e.g., Learn Web Dev"
                className="w-full px-4 py-3 rounded-xl outline-none"
                style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', border: '3px solid #000' }}
              />
            </div>
            <div>
              <label className="block mb-2 flex items-center gap-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
                <Calendar className="w-4 h-4" />
                DEADLINE
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-4 py-3 rounded-xl outline-none"
                style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', border: '3px solid #000' }}
              />
            </div>
          </div>

          {/* AI Info */}
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-4" style={{ border: '3px solid #A855F7' }}>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-5 h-5 text-purple-600" />
              <p className="text-purple-800" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
                AI-POWERED TASK BREAKDOWN
              </p>
            </div>
            <p className="text-purple-700" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
              AI will automatically break down your goal into daily tasks with learning resources and practice exercises!
            </p>
          </div>

          {/* Partner Invitation */}
          <div>
            <label className="block mb-2 flex items-center gap-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
              <Users className="w-4 h-4" />
              INVITE PARTNERS (OPTIONAL - UP TO 4)
            </label>
            
            {allUsers.filter(u => u.id !== currentUser.id).length === 0 ? (
              <div className="bg-blue-50 rounded-xl p-4" style={{ border: '3px solid #BFDBFE' }}>
                <p className="text-blue-800 mb-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                  No other users yet. To add a partner:
                </p>
                <ol className="text-blue-700 list-decimal list-inside space-y-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                  <li>Open app in another tab/device</li>
                  <li>Create a second account</li>
                  <li>Come back and invite that user</li>
                </ol>
              </div>
            ) : (
              <div>
                {/* Search Bar */}
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search username to invite..."
                      className="w-full pl-12 pr-4 py-3 rounded-xl outline-none"
                      style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', border: '3px solid #000' }}
                      disabled={invitedUserIds.length >= 4}
                    />
                  </div>
                  {invitedUserIds.length >= 4 && (
                    <p className="text-orange-600 mt-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                      ⚠️ Maximum 4 partners reached
                    </p>
                  )}
                </div>

                {/* Search Results */}
                {searchQuery && filteredUsers.length > 0 && invitedUserIds.length < 4 && (
                  <div className="mb-4 max-h-48 overflow-y-auto space-y-2 bg-gray-50 rounded-xl p-3" style={{ border: '3px solid #000' }}>
                    <p className="text-gray-600 mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '10px' }}>
                      SEARCH RESULTS
                    </p>
                    {filteredUsers.map(user => (
                      <button
                        key={user.id}
                        onClick={() => handleInviteUser(user.id)}
                        className="w-full p-3 rounded-xl bg-white hover:bg-purple-50 transition-all flex items-center justify-between group"
                        style={{ border: '2px solid #000' }}
                      >
                        <div className="flex items-center gap-3">
                          <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={32} />
                          <div className="text-left">
                            <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>{user.username}</p>
                            <p className="text-xs text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)' }}>{user.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 bg-purple-100 px-3 py-1 rounded-lg group-hover:bg-purple-200" style={{ border: '2px solid #000' }}>
                          <Send className="w-4 h-4 text-purple-600" />
                          <span className="text-purple-600" style={{ fontFamily: 'var(--font-pixel)', fontSize: '10px' }}>INVITE</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {searchQuery && filteredUsers.length === 0 && invitedUserIds.length < 4 && (
                  <div className="mb-4 bg-gray-50 rounded-xl p-4 text-center" style={{ border: '3px solid #E5E7EB' }}>
                    <p className="text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                      No users found with username "{searchQuery}"
                    </p>
                  </div>
                )}

                {/* Invited Users */}
                {invitedUserIds.length > 0 && (
                  <div className="bg-green-50 rounded-xl p-4" style={{ border: '3px solid #BBF7D0' }}>
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <p className="text-green-800" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
                        INVITATIONS TO SEND ({invitedUserIds.length}/4)
                      </p>
                    </div>
                    <div className="space-y-2">
                      {invitedUsers.map(user => (
                        <div
                          key={user.id}
                          className="bg-white rounded-xl p-3 flex items-center justify-between"
                          style={{ border: '2px solid #000' }}
                        >
                          <div className="flex items-center gap-3">
                            <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={32} />
                            <div>
                              <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>{user.username}</p>
                              <p className="text-xs text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)' }}>Will receive invitation</p>
                            </div>
                          </div>
                          <button
                            onClick={() => handleRemoveInvite(user.id)}
                            className="p-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-600 transition-all"
                            style={{ border: '2px solid #000' }}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {invitedUserIds.length === 0 && !searchQuery && (
                  <div className="bg-gray-50 rounded-xl p-4 text-center" style={{ border: '3px solid #E5E7EB' }}>
                    <Users className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                    <p className="text-gray-500" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                      Search for users to invite them to your goal
                    </p>
                    <p className="text-gray-400 mt-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '10px' }}>
                      They'll receive a notification to join
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="w-4 h-4"
              style={{ border: '2px solid #000' }}
            />
            <label className="text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>Make this goal public (allow others to join)</label>
          </div>

          {isPublic && (
            <div className="bg-blue-50 rounded-xl p-4" style={{ border: '3px solid #BFDBFE' }}>
              <p className="text-blue-800 mb-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                🌐 When public, other users can find and join your goal to collaborate as accountability partners!
              </p>
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={!goalName.trim() || !deadline || isGenerating}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white flex items-center justify-center gap-2 hover:shadow-lg transition-all disabled:opacity-50 transform hover:scale-105"
            style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px', border: '4px solid #000' }}
          >
            {isGenerating ? (
              <>
                <Sparkles className="w-5 h-5 animate-spin" />
                AI CREATING...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                CREATE GOAL {invitedUserIds.length > 0 && `& SEND ${invitedUserIds.length} INVITE${invitedUserIds.length > 1 ? 'S' : ''}`}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
