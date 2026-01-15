import { useState } from 'react';
import { User, Goal, Task, HistoryData } from '../types';
import { CheckCircle2, Circle, ChevronRight, ExternalLink, Users, BookOpen, Wrench } from 'lucide-react';
import CatDoodle from './CatDoodle';
import PixelIcon from './PixelIcon';

interface ChecklistBentoProps {
  currentUser: User;
  partner?: User;
  goal: Goal;
  setGoal: (goal: Goal) => void;
  historyData: HistoryData;
  setHistoryData: (data: HistoryData) => void;
  allUsers: User[];
}

export default function ChecklistBento({ currentUser, partner, goal, setGoal, historyData, setHistoryData, allUsers }: ChecklistBentoProps) {
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [showAllUsers, setShowAllUsers] = useState(false);

  // Get all participants in this goal
  const participants = allUsers.filter(u => goal.participants.includes(u.id));

  const getCurrentUserTasks = () => {
    // Only show tasks for the current day that are not completed
    return goal.tasks.filter(task => {
      if (task.day !== goal.currentDay) return false;
      if (task.completed[currentUser.id]) return false;
      return true;
    });
  };

  const getPartnerTasks = () => {
    if (!partner) return [];
    // Show all tasks for current day for partner (to see their progress)
    return goal.tasks.filter(task => task.day === goal.currentDay);
  };

  const partnerTasks = getPartnerTasks();
  const partnerCompletedToday = partner ? partnerTasks.filter(t => t.completed[partner.id]).length : 0;
  const partnerTotalToday = partnerTasks.length;
  const partnerDoneToday = partnerTotalToday > 0 && partnerCompletedToday === partnerTotalToday;

  const handleToggleTask = (taskId: string) => {
    const updatedTasks = goal.tasks.map(task => {
      if (task.id === taskId) {
        const isCompleting = !task.completed[currentUser.id];
        return {
          ...task,
          completed: {
            ...task.completed,
            [currentUser.id]: isCompleting,
          },
          completedAt: {
            ...(task.completedAt || {}),
            [currentUser.id]: isCompleting ? new Date().toISOString() : '',
          },
        };
      }
      return task;
    });

    const updatedGoal = { ...goal, tasks: updatedTasks };
    setGoal(updatedGoal);

    // Update history
    setHistoryData({
      ...historyData,
      tasks: updatedTasks,
    });
  };

  const handleNextDay = () => {
    const allCurrentDayTasksCompleted = goal.tasks
      .filter(task => task.day === goal.currentDay)
      .every(task => task.completed[currentUser.id] && (partner ? task.completed[partner.id] : true));

    if (allCurrentDayTasksCompleted) {
      setGoal({ ...goal, currentDay: goal.currentDay + 1 });
    }
  };

  const currentUserTasks = getCurrentUserTasks();

  return (
    <div className="rounded-2xl p-6 shadow-2xl h-full flex flex-col relative overflow-hidden" style={{
      background: 'linear-gradient(135deg, #F472B6 0%, #EC4899 100%)',
      border: '6px solid #000',
      boxShadow: '12px 12px 0 rgba(0,0,0,0.3)'
    }}>
      {/* Pixel decoration */}
      <div className="absolute bottom-4 left-4 w-6 h-6 bg-white/20" style={{ 
        clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%)',
        animation: 'pixelPop 2s ease-in-out infinite'
      }} />
      
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <PixelIcon type="calendar" size={28} className="text-black" />
          <h3 className="text-black" style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}>DAY {goal.currentDay}</h3>
        </div>
        <button
          onClick={handleNextDay}
          className="px-4 py-2 bg-white/30 hover:bg-white/50 rounded-lg text-white flex items-center gap-2 transition-all transform hover:scale-105 backdrop-blur-sm"
          style={{ fontFamily: 'var(--font-pixel)', border: '3px solid #000', fontSize: '12px' }}
        >
          NEXT
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Team Progress Section */}
      {participants.length > 1 && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-white" />
              <p className="text-white" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>TEAM PROGRESS</p>
            </div>
            <button
              onClick={() => setShowAllUsers(!showAllUsers)}
              className="text-white hover:bg-white/20 px-2 py-1 rounded transition-all"
              style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '11px' }}
            >
              {showAllUsers ? '▼ HIDE' : '▶ SHOW'}
            </button>
          </div>
          
          {showAllUsers && (
            <div className="space-y-2">
              {participants.map(participant => {
                const todayTasks = goal.tasks.filter(task => task.day === goal.currentDay);
                const completedTasksList = todayTasks.filter(task => task.completed[participant.id]);
                const totalTasks = todayTasks.length;
                const isDone = totalTasks > 0 && completedTasksList.length === totalTasks;

                return (
                  <div 
                    key={participant.id}
                    className={`p-3 rounded-lg backdrop-blur-sm ${
                      isDone ? 'bg-green-400/30 border-3 border-green-300' : 'bg-white/20 border-3 border-white/40'
                    }`}
                    style={{ border: '2px solid rgba(255,255,255,0.3)' }}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <CatDoodle variant={parseInt(participant.catIcon)} color={participant.color} size={28} />
                      <div className="flex-1">
                        <p className="text-white" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                          {participant.username}
                          {participant.id === currentUser.id && (
                            <span className="ml-1 text-yellow-300" style={{ fontSize: '12px' }}>(YOU)</span>
                          )}
                        </p>
                        <p className="text-white/80" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '11px' }}>
                          {completedTasksList.length}/{totalTasks} completed
                        </p>
                      </div>
                      {isDone && (
                        <CheckCircle2 className="w-5 h-5 text-green-300 animate-pulse" />
                      )}
                    </div>
                    
                    {/* Completed tasks list */}
                    {completedTasksList.length > 0 && (
                      <div className="mt-3 space-y-2 max-h-40 overflow-y-auto">
                        {completedTasksList.map(task => {
                          const completedTime = task.completedAt?.[participant.id];
                          const timeDisplay = completedTime 
                            ? new Date(completedTime).toLocaleTimeString('en-US', { 
                                hour: '2-digit', 
                                minute: '2-digit',
                                hour12: true 
                              })
                            : 'Unknown';

                          return (
                            <div 
                              key={task.id}
                              className="bg-white/10 rounded p-2 flex items-start justify-between gap-2"
                              style={{ border: '1px solid rgba(255,255,255,0.2)' }}
                            >
                              <div className="flex-1">
                                <p className="text-white" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                                  ✓ {task.name}
                                </p>
                              </div>
                              <p className="text-white/70" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '10px', whiteSpace: 'nowrap' }}>
                                {timeDisplay}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {completedTasksList.length === 0 && (
                      <p className="text-white/60 text-center mt-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '11px' }}>
                        No tasks completed yet
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {!showAllUsers && (
            <div className="flex -space-x-2">
              {participants.map(participant => {
                const todayTasks = goal.tasks.filter(task => task.day === goal.currentDay);
                const completedTasks = todayTasks.filter(task => task.completed[participant.id]).length;
                const totalTasks = todayTasks.length;
                const isDone = totalTasks > 0 && completedTasks === totalTasks;

                return (
                  <div 
                    key={participant.id}
                    className="relative bg-white rounded-full p-1 transform hover:scale-110 transition-transform"
                    style={{ border: '2px solid #000' }}
                    title={`${participant.username}: ${completedTasks}/${totalTasks} tasks`}
                  >
                    <CatDoodle variant={parseInt(participant.catIcon)} color={participant.color} size={32} />
                    {isDone && (
                      <div className="absolute -top-1 -right-1 bg-green-500 rounded-full w-4 h-4 flex items-center justify-center" style={{ border: '2px solid #000' }}>
                        <CheckCircle2 className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-4">
        {/* Current User's Tasks */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <CatDoodle variant={parseInt(currentUser.catIcon)} color={currentUser.color} size={40} />
            <p className="text-white" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>YOUR TASKS</p>
          </div>

          {currentUserTasks.length === 0 ? (
            <div className="bg-green-400/50 rounded-xl p-6 text-center backdrop-blur-sm border-4 border-green-300 animate-pulse">
              <p className="text-white" style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>ALL DONE!</p>
              <p className="text-white/90 mt-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>Great job!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {currentUserTasks.map(task => (
                <div key={task.id} className="bg-white/95 rounded-xl p-4 backdrop-blur-sm transform hover:scale-[1.02] transition-transform" style={{ border: '3px solid #000' }}>
                  {/* Task Type Badge */}
                  {task.taskType && (
                    <div className="mb-2">
                      {task.taskType === 'learning' ? (
                        <div className="inline-flex items-center gap-1 px-3 py-1 rounded-lg" style={{ 
                          background: 'linear-gradient(135deg, #A78BFA 0%, #8B5CF6 100%)',
                          border: '2px solid #000'
                        }}>
                          <BookOpen className="w-4 h-4 text-white" />
                          <span className="text-white" style={{ fontFamily: 'var(--font-pixel)', fontSize: '10px' }}>
                            LEARN
                          </span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 px-3 py-1 rounded-lg" style={{ 
                          background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                          border: '2px solid #000'
                        }}>
                          <Wrench className="w-4 h-4 text-white" />
                          <span className="text-white" style={{ fontFamily: 'var(--font-pixel)', fontSize: '10px' }}>
                            PRACTICE
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                  
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={task.completed[currentUser.id] || false}
                      onChange={() => handleToggleTask(task.id)}
                      className="w-5 h-5 mt-1 cursor-pointer accent-pink-500"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <div className="flex-1">
                      <h4 className="mb-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>{task.name}</h4>
                      <p className="text-gray-600 text-sm mb-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>{task.description}</p>
                      {task.link && (
                        <a
                          href={task.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white transition-all transform hover:scale-105"
                          style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px', border: '2px solid #000' }}
                        >
                          <ExternalLink className="w-4 h-4" />
                          {task.taskType === 'learning' ? 'View Resource' : 'View Link'}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}