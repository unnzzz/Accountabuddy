import { useState } from 'react';
import { User, Goal } from '../types';
import { CheckCircle2, Circle, Calendar, TrendingUp, Edit2, Save, X, Plus, PlusCircle, LogOut, Trash2, History, Sparkles } from 'lucide-react';
import CatDoodle from './CatDoodle';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface GoalsTabProps {
  goal: Goal;
  users: User[];
  currentUser: User;
  setGoal: (goal: Goal) => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
  onShowHistory: () => void;
  onDeleteGoal: (goalId: string) => void;
}

export default function GoalsTab({ goal, users, currentUser, setGoal, onLogout, onDeleteAccount, onShowHistory, onDeleteGoal }: GoalsTabProps) {
  const [editingTask, setEditingTask] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', description: '', link: '' });
  const [addingTaskToDay, setAddingTaskToDay] = useState<number | null>(null);
  const [newTaskForm, setNewTaskForm] = useState({ name: '', description: '', link: '' });
  const [showAddDayModal, setShowAddDayModal] = useState(false);
  const [newDayNumber, setNewDayNumber] = useState<number>(1);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiEditingTask, setAiEditingTask] = useState<string | null>(null);
  const [aiAddingToDay, setAiAddingToDay] = useState<number | null>(null);
  const [showDeleteGoalConfirm, setShowDeleteGoalConfirm] = useState(false);
  const [aiPromptNote, setAiPromptNote] = useState<string>(''); // User's custom instruction for AI
  const [showAiPromptInput, setShowAiPromptInput] = useState<string | null>(null); // Task ID to show prompt for
  
  const getUserById = (userId: string) => users.find(u => u.id === userId);
  
  // Group tasks by day
  const tasksByDay = goal.tasks.reduce((acc, task) => {
    if (!acc[task.day]) {
      acc[task.day] = [];
    }
    acc[task.day].push(task);
    return acc;
  }, {} as Record<number, typeof goal.tasks>);

  const days = Object.keys(tasksByDay).map(Number).sort((a, b) => a - b);

  const handleEditTask = (taskId: string) => {
    const task = goal.tasks.find(t => t.id === taskId);
    if (task) {
      setEditingTask(taskId);
      setEditForm({ name: task.name, description: task.description, link: task.link || '' });
    }
  };

  const handleSaveTask = (taskId: string) => {
    const updatedTasks = goal.tasks.map(task => {
      if (task.id === taskId) {
        return {
          ...task,
          name: editForm.name,
          description: editForm.description,
          link: editForm.link,
        };
      }
      return task;
    });

    setGoal({ ...goal, tasks: updatedTasks });
    setEditingTask(null);
  };

  const handleCancelEdit = () => {
    setEditingTask(null);
    setEditForm({ name: '', description: '', link: '' });
  };

  const handleAddTaskToDay = (day: number) => {
    if (!newTaskForm.name.trim()) return;
    
    const completedStatus = goal.participants.reduce((acc, userId) => {
      acc[userId] = false;
      return acc;
    }, {} as Record<string, boolean>);

    const newTask = {
      id: `task-${Date.now()}-${Math.random()}`,
      name: newTaskForm.name,
      description: newTaskForm.description,
      link: newTaskForm.link || '',
      day: day,
      completed: completedStatus,
    };

    setGoal({ ...goal, tasks: [...goal.tasks, newTask] });
    setNewTaskForm({ name: '', description: '', link: '' });
    setAddingTaskToDay(null);
  };

  const handleAddDay = () => {
    if (!newDayNumber || newDayNumber < 1) {
      alert('Please enter a valid day number (1 or greater)');
      return;
    }
    
    // Check if day already exists
    if (tasksByDay[newDayNumber]) {
      alert('This day already exists! Choose a different day number.');
      return;
    }

    // Close modal and open task adding form for this day
    setShowAddDayModal(false);
    setAddingTaskToDay(newDayNumber);
    
    // Update the suggested next day number
    const maxDay = days.length > 0 ? Math.max(...days) : 0;
    setNewDayNumber(maxDay + 1);
  };

  // AI-powered task editing
  const handleAiEditTask = async (taskId: string) => {
    const task = goal.tasks.find(t => t.id === taskId);
    if (!task || !task.name.trim()) return;
    
    if (!aiPromptNote.trim()) {
      alert('Please enter instructions on how to change this task!');
      return;
    }
    
    setAiEditingTask(taskId);
    setAiGenerating(true);
    
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-d4b588e8/generate-single-task`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({
          taskName: task.name,
          goalContext: goal.name,
          day: task.day,
          preferredType: 'auto', // Auto-detect based on day number
          customPrompt: aiPromptNote.trim() // User's custom instructions
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate task details');
      }
      
      const data = await response.json();
      
      if (data.warning) {
        console.warn('⚠️', data.warning);
      }
      
      // Update the task with AI-generated details
      const updatedTasks = goal.tasks.map(t => {
        if (t.id === taskId) {
          return {
            ...t,
            name: data.task.name,
            description: data.task.description,
            link: data.task.link || t.link,
          };
        }
        return t;
      });
      
      setGoal({ ...goal, tasks: updatedTasks });
      
      console.log('✅ Task enhanced with AI:', data.task.name);
      
      // Clear the prompt input and close it
      setAiPromptNote('');
      setShowAiPromptInput(null);
    } catch (error) {
      console.error('Error generating task details with AI:', error);
      alert('Failed to enhance task with AI. Please try again.');
    } finally {
      setAiGenerating(false);
      setAiEditingTask(null);
    }
  };

  // AI-powered task adding
  const handleAiAddTask = async (day: number) => {
    if (!newTaskForm.name.trim()) {
      alert('Please enter a task name first!');
      return;
    }
    
    setAiAddingToDay(day);
    setAiGenerating(true);
    
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-d4b588e8/generate-single-task`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({
          taskName: newTaskForm.name,
          goalContext: goal.name,
          day: day,
          preferredType: 'auto' // Auto-detect based on day number
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate task details');
      }
      
      const data = await response.json();
      
      if (data.warning) {
        console.warn('⚠️', data.warning);
      }
      
      // Update form with AI-generated content
      setNewTaskForm({
        name: data.task.name,
        description: data.task.description,
        link: data.task.link || newTaskForm.link,
      });
      
      console.log('✅ Task details generated with AI:', data.task.name);
    } catch (error) {
      console.error('Error generating task details with AI:', error);
      alert('Failed to generate task details with AI. Please edit manually.');
    } finally {
      setAiGenerating(false);
      setAiAddingToDay(null);
    }
  };

  // Toggle task completion for current user
  const handleToggleTaskCompletion = (taskId: string, userId: string) => {
    const updatedTasks = goal.tasks.map(task => {
      if (task.id === taskId) {
        const isCompleting = !task.completed[userId];
        return {
          ...task,
          completed: {
            ...task.completed,
            [userId]: isCompleting,
          },
          completedAt: {
            ...(task.completedAt || {}),
            [userId]: isCompleting ? new Date().toISOString() : '',
          },
        };
      }
      return task;
    });

    setGoal({ ...goal, tasks: updatedTasks });
  };

  const daysUntilDeadline = Math.ceil((new Date(goal.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

  return (
    <div className="space-y-6">
      {/* Top Menu Bar */}

      {/* Goal Overview */}
      <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-3xl p-8 shadow-xl text-white border-2 border-purple-700" style={{ border: '4px solid #000' }}>
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <h1 className="mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '24px' }}>{goal.name}</h1>
            <p className="text-white/90 mb-6" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>Deadline: {new Date(goal.deadline).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
          </div>
          <button
            onClick={() => setShowDeleteGoalConfirm(true)}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-all transform hover:scale-105 flex items-center gap-2"
            style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '3px solid #000' }}
            title="Delete this goal permanently"
          >
            <Trash2 className="w-4 h-4" />
            DELETE GOAL
          </button>
        </div>
        
        <div className="grid grid-cols-4 gap-6">
          <div className="bg-white/20 rounded-2xl p-6 text-center">
            <Calendar className="w-8 h-8 mx-auto mb-2" />
            <p className="text-3xl mb-1" style={{ fontFamily: 'var(--font-pixel)', fontSize: '28px' }}>{days.length}</p>
            <p className="text-white/80" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>Total Days</p>
          </div>
          <div className="bg-white/20 rounded-2xl p-6 text-center">
            <TrendingUp className="w-8 h-8 mx-auto mb-2" />
            <p className="text-3xl mb-1" style={{ fontFamily: 'var(--font-pixel)', fontSize: '28px' }}>{goal.tasks.length}</p>
            <p className="text-white/80" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>Total Tasks</p>
          </div>
          <div className="bg-white/20 rounded-2xl p-6 text-center">
            <CheckCircle2 className="w-8 h-8 mx-auto mb-2" />
            <p className="text-3xl mb-1" style={{ fontFamily: 'var(--font-pixel)', fontSize: '28px' }}>Day {goal.currentDay}</p>
            <p className="text-white/80" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>Current Day</p>
          </div>
          <div className="bg-white/20 rounded-2xl p-6 text-center">
            <Calendar className="w-8 h-8 mx-auto mb-2" />
            <p className="text-3xl mb-1" style={{ fontFamily: 'var(--font-pixel)', fontSize: '28px' }}>{daysUntilDeadline}</p>
            <p className="text-white/80" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>Days Left</p>
          </div>
        </div>
      </div>

      {/* Roadmap */}
      <div className="bg-white rounded-3xl p-8 shadow-xl border-2 border-gray-200" style={{ border: '4px solid #000' }}>
        <div className="flex justify-between items-center mb-6">
          <h2 style={{ fontFamily: 'var(--font-pixel)', fontSize: '22px' }}>Complete Roadmap</h2>
          <button
            onClick={() => {
              const maxDay = days.length > 0 ? Math.max(...days) : 0;
              setNewDayNumber(maxDay + 1);
              setShowAddDayModal(true);
            }}
            className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:shadow-lg transition-all transform hover:scale-105 flex items-center gap-2"
            style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '3px solid #000' }}
          >
            <Plus className="w-4 h-4" />
            ADD DAY
          </button>
        </div>
        
        <div className="space-y-8">
          {/* Display add task form for a new day if addingTaskToDay is set but day doesn't exist yet */}
          {addingTaskToDay !== null && !days.includes(addingTaskToDay) && (
            <div className="relative">
              <div className="relative rounded-2xl">
                {/* Day Header */}
                <div className="p-6 rounded-2xl border-2 bg-purple-100 border-purple-300">
                  <div className="flex items-center gap-4">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center border-2 bg-purple-500 text-white border-purple-700"
                      style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}
                    >
                      {addingTaskToDay}
                    </div>
                    <div className="flex-1">
                      <h3 style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>
                        Day {addingTaskToDay} (New)
                      </h3>
                      <p className="text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>Add your first task</p>
                    </div>
                  </div>
                </div>

                {/* Add Task Form */}
                <div className="mt-4 ml-20">
                  <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-4">
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={newTaskForm.name}
                        onChange={(e) => setNewTaskForm({ ...newTaskForm, name: e.target.value })}
                        placeholder="Task name"
                        className="w-full px-3 py-2 rounded-lg border-2 border-gray-300 focus:border-purple-500 outline-none"
                        style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
                      />
                      <textarea
                        value={newTaskForm.description}
                        onChange={(e) => setNewTaskForm({ ...newTaskForm, description: e.target.value })}
                        placeholder="Task description"
                        rows={2}
                        className="w-full px-3 py-2 rounded-lg border-2 border-gray-300 focus:border-purple-500 outline-none resize-none"
                        style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
                      />
                      <input
                        type="url"
                        value={newTaskForm.link}
                        onChange={(e) => setNewTaskForm({ ...newTaskForm, link: e.target.value })}
                        placeholder="Related link (optional)"
                        className="w-full px-3 py-2 rounded-lg border-2 border-gray-300 focus:border-purple-500 outline-none"
                        style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAddTaskToDay(addingTaskToDay)}
                          className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2"
                          style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
                        >
                          <Save className="w-4 h-4" />
                          Add Task
                        </button>
                        <button
                          onClick={() => {
                            setAddingTaskToDay(null);
                            setNewTaskForm({ name: '', description: '', link: '' });
                          }}
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center gap-2"
                          style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
                        >
                          <X className="w-4 h-4" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {days.map((day, dayIndex) => {
            const dayTasks = tasksByDay[day];
            const isCurrentDay = day === goal.currentDay;
            const isPastDay = day < goal.currentDay;

            return (
              <div key={day} className="relative">
                {/* Timeline connector */}
                {dayIndex < days.length - 1 && (
                  <div className="absolute left-6 top-16 w-1 h-full bg-gray-200" />
                )}

                <div className={`relative ${isCurrentDay ? 'ring-4 ring-purple-500' : ''} rounded-2xl`}>
                  {/* Day Header */}
                  <div
                    className={`p-6 rounded-2xl border-2 ${
                      isPastDay
                        ? 'bg-green-100 border-green-300'
                        : isCurrentDay
                        ? 'bg-purple-100 border-purple-300'
                        : 'bg-gray-100 border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center border-2 ${
                          isPastDay
                            ? 'bg-green-500 text-white border-green-700'
                            : isCurrentDay
                            ? 'bg-purple-500 text-white border-purple-700'
                            : 'bg-gray-300 text-gray-600 border-gray-400'
                        }`}
                        style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}
                      >
                        {day}
                      </div>
                      <div className="flex-1">
                        <h3 style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>
                          Day {day}
                          {isCurrentDay && ' (Current)'}
                        </h3>
                        <p className="text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>{dayTasks.length} tasks</p>
                      </div>
                    </div>
                  </div>

                  {/* Tasks for this day */}
                  <div className="mt-4 ml-20 space-y-3">
                    {dayTasks.map(task => (
                      <div key={task.id} className="bg-white border-2 border-gray-200 rounded-xl p-4 shadow-sm">
                        {editingTask === task.id ? (
                          <div className="space-y-3">
                            <input
                              type="text"
                              value={editForm.name}
                              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                              placeholder="Task name"
                              className="w-full px-3 py-2 rounded-lg border-2 border-gray-300 focus:border-purple-500 outline-none"
                              style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
                            />
                            <textarea
                              value={editForm.description}
                              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                              placeholder="Task description"
                              rows={2}
                              className="w-full px-3 py-2 rounded-lg border-2 border-gray-300 focus:border-purple-500 outline-none resize-none"
                              style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
                            />
                            <input
                              type="url"
                              value={editForm.link}
                              onChange={(e) => setEditForm({ ...editForm, link: e.target.value })}
                              placeholder="Related link (optional)"
                              className="w-full px-3 py-2 rounded-lg border-2 border-gray-300 focus:border-purple-500 outline-none"
                              style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSaveTask(task.id)}
                                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2"
                                style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
                              >
                                <Save className="w-4 h-4" />
                                Save
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center gap-2"
                                style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
                              >
                                <X className="w-4 h-4" />
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex justify-between items-start mb-3">
                              <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>{task.name}</p>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => {
                                    if (showAiPromptInput === task.id) {
                                      setShowAiPromptInput(null);
                                      setAiPromptNote('');
                                    } else {
                                      setShowAiPromptInput(task.id);
                                    }
                                  }}
                                  disabled={aiGenerating && aiEditingTask === task.id}
                                  className="p-2 hover:bg-gradient-to-r hover:from-purple-100 hover:to-pink-100 rounded-lg transition-all"
                                  title="Enhance with AI"
                                >
                                  {aiGenerating && aiEditingTask === task.id ? (
                                    <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                                  ) : (
                                    <Sparkles className="w-4 h-4 text-purple-500" />
                                  )}
                                </button>
                                <button
                                  onClick={() => handleEditTask(task.id)}
                                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                  title="Edit task"
                                >
                                  <Edit2 className="w-4 h-4 text-gray-500" />
                                </button>
                              </div>
                            </div>
                            
                            {/* AI Prompt Input */}
                            {showAiPromptInput === task.id && (
                              <div className="mb-3 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-4" style={{ border: '2px solid #A855F7' }}>
                                <div className="flex items-center gap-2 mb-2">
                                  <Sparkles className="w-4 h-4 text-purple-600" />
                                  <p className="text-purple-800" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
                                    HOW SHOULD AI CHANGE THIS TASK?
                                  </p>
                                </div>
                                <textarea
                                  value={aiPromptNote}
                                  onChange={(e) => setAiPromptNote(e.target.value)}
                                  placeholder="e.g., 'Make it more beginner-friendly', 'Add more YouTube videos', 'Focus on practical examples', 'Include specific tools'"
                                  rows={2}
                                  className="w-full px-3 py-2 rounded-lg border-2 border-purple-300 focus:border-purple-500 outline-none resize-none mb-3"
                                  style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}
                                />
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => handleAiEditTask(task.id)}
                                    disabled={aiGenerating || !aiPromptNote.trim()}
                                    className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                    style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
                                  >
                                    <Sparkles className="w-4 h-4" />
                                    GENERATE WITH AI
                                  </button>
                                  <button
                                    onClick={() => {
                                      setShowAiPromptInput(null);
                                      setAiPromptNote('');
                                    }}
                                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center gap-2"
                                    style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
                                  >
                                    <X className="w-4 h-4" />
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}
                            
                            <p className="text-sm text-gray-600 mb-3" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>{task.description}</p>
                            {task.link && (
                              <a
                                href={task.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-blue-600 hover:underline mb-3 block"
                                style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}
                              >
                                🔗 {task.link}
                              </a>
                            )}
                            
                            {/* Completion status for each user */}
                            <div className="flex gap-4 pt-3 border-t border-gray-200">
                              {Object.entries(task.completed).map(([userId, completed]) => {
                                const user = getUserById(userId);
                                const isCurrentUser = userId === currentUser.id;
                                return (
                                  <div key={userId} className="flex items-center gap-2">
                                    {user && <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={24} />}
                                    <span className="text-sm" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>{user?.username}</span>
                                    {isCurrentUser ? (
                                      <button
                                        onClick={() => handleToggleTaskCompletion(task.id, userId)}
                                        className="hover:scale-110 transition-transform cursor-pointer"
                                        title={completed ? "Click to uncheck" : "Click to check"}
                                      >
                                        {completed ? (
                                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                                        ) : (
                                          <Circle className="w-5 h-5 text-gray-300" />
                                        )}
                                      </button>
                                    ) : (
                                      <>
                                        {completed ? (
                                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                                        ) : (
                                          <Circle className="w-5 h-5 text-gray-300" />
                                        )}
                                      </>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                    
                    {/* Add Task Button */}
                    {addingTaskToDay === day ? (
                      <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-4">
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={newTaskForm.name}
                            onChange={(e) => setNewTaskForm({ ...newTaskForm, name: e.target.value })}
                            placeholder="Task name"
                            className="w-full px-3 py-2 rounded-lg border-2 border-gray-300 focus:border-purple-500 outline-none"
                            style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
                          />
                          <textarea
                            value={newTaskForm.description}
                            onChange={(e) => setNewTaskForm({ ...newTaskForm, description: e.target.value })}
                            placeholder="Task description"
                            rows={2}
                            className="w-full px-3 py-2 rounded-lg border-2 border-gray-300 focus:border-purple-500 outline-none resize-none"
                            style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
                          />
                          <input
                            type="url"
                            value={newTaskForm.link}
                            onChange={(e) => setNewTaskForm({ ...newTaskForm, link: e.target.value })}
                            placeholder="Related link (optional)"
                            className="w-full px-3 py-2 rounded-lg border-2 border-gray-300 focus:border-purple-500 outline-none"
                            style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleAiAddTask(day)}
                              disabled={aiGenerating && aiAddingToDay === day || !newTaskForm.name.trim()}
                              className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                              style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
                              title="Generate details with AI"
                            >
                              {aiGenerating && aiAddingToDay === day ? (
                                <>
                                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  AI
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-4 h-4" />
                                  AI Fill
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => handleAddTaskToDay(day)}
                              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2"
                              style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
                            >
                              <Save className="w-4 h-4" />
                              Add Task
                            </button>
                            <button
                              onClick={() => {
                                setAddingTaskToDay(null);
                                setNewTaskForm({ name: '', description: '', link: '' });
                              }}
                              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center gap-2"
                              style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', border: '2px solid #000' }}
                            >
                              <X className="w-4 h-4" />
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setAddingTaskToDay(day)}
                        className="w-full py-3 bg-gradient-to-r from-blue-100 to-cyan-100 hover:from-blue-200 hover:to-cyan-200 rounded-xl border-2 border-dashed border-blue-400 transition-all flex items-center justify-center gap-2"
                        style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}
                      >
                        <PlusCircle className="w-5 h-5 text-blue-600" />
                        <span className="text-blue-600">ADD TASK TO DAY {day}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Important Topics */}
      {goal.importantTopics.length > 0 && (
        <div className="bg-gradient-to-br from-green-400 to-emerald-500 rounded-3xl p-8 shadow-xl border-2 border-green-600" style={{ border: '4px solid #000' }}>
          <h2 className="text-white mb-6" style={{ fontFamily: 'var(--font-pixel)', fontSize: '20px' }}>Important Topics Throughout Goal</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {goal.importantTopics.map(topic => {
              const user = getUserById(topic.createdBy);
              return (
                <div key={topic.id} className="bg-white rounded-2xl p-4 border-2 border-gray-200">
                  <div className="flex items-center gap-2 mb-2">
                    {user && <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={24} />}
                    <span className="text-sm text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>{user?.username}</span>
                  </div>
                  <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>{topic.content}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Day Modal */}
      {showAddDayModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
            <h2 className="mb-6" style={{ fontFamily: 'var(--font-pixel)', fontSize: '20px' }}>Add New Day</h2>
            
            <div className="mb-6">
              <label className="block mb-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                Day Number
              </label>
              <input
                type="number"
                min="1"
                value={newDayNumber}
                onChange={(e) => setNewDayNumber(parseInt(e.target.value))}
                className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-purple-500 outline-none"
                style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}
              />
              <p className="mt-2 text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                Suggested: Day {Math.max(...days, 0) + 1}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowAddDayModal(false)}
                className="flex-1 px-6 py-3 bg-gray-200 hover:bg-gray-300 text-black rounded-xl transition-all transform hover:scale-105"
                style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
              >
                CANCEL
              </button>
              <button
                onClick={handleAddDay}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:shadow-lg text-white rounded-xl transition-all transform hover:scale-105"
                style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
              >
                ADD DAY
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Goal Confirmation Modal */}
      {showDeleteGoalConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
            <h2 className="mb-4 text-red-600" style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>⚠️ DELETE GOAL</h2>
            
            <div className="mb-6">
              <p className="mb-4" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>
                Are you sure you want to permanently delete this goal?
              </p>
              <div className="bg-red-50 rounded-xl p-4 mb-4" style={{ border: '3px solid #FCA5A5' }}>
                <p className="text-red-800 mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
                  "{goal.name}"
                </p>
                <p className="text-red-700 mb-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                  This will permanently delete:
                </p>
                <ul className="text-red-700 list-disc list-inside space-y-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                  <li>All {goal.tasks.length} tasks in this goal</li>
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
                onClick={() => setShowDeleteGoalConfirm(false)}
                className="flex-1 px-6 py-3 bg-gray-200 hover:bg-gray-300 text-black rounded-xl transition-all transform hover:scale-105"
                style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
              >
                CANCEL
              </button>
              <button
                onClick={() => {
                  onDeleteGoal(goal.id);
                  setShowDeleteGoalConfirm(false);
                }}
                className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-all transform hover:scale-105"
                style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
              >
                DELETE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}