import { User, Goal } from '../types';
import { Award, Zap, Target } from 'lucide-react';
import CatDoodle from './CatDoodle';
import PixelIcon from './PixelIcon';

interface ProgressBentoProps {
  currentUser: User;
  goal: Goal;
  allUsers: User[];
}

export default function ProgressBento({ currentUser, goal, allUsers }: ProgressBentoProps) {
  const participants = allUsers.filter(u => goal.participants.includes(u.id));

  const calculateProgress = (userId: string) => {
    const completedTasks = goal.tasks.filter(task => task.completed[userId]).length;
    const totalTasks = goal.tasks.length;
    return totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
  };

  const getTodayCompletion = (userId: string) => {
    const todayTasks = goal.tasks.filter(t => t.day === goal.currentDay);
    const completedToday = todayTasks.filter(t => t.completed[userId]).length;
    return { completed: completedToday, total: todayTasks.length };
  };

  return (
    <div className="rounded-2xl p-6 shadow-2xl h-full relative overflow-hidden" style={{ 
      background: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
      border: '6px solid #000',
      boxShadow: '12px 12px 0 rgba(0,0,0,0.3)'
    }}>
      
      <div className="flex items-center gap-2 mb-6">
        <PixelIcon type="trending" size={28} className="text-black" />
        <h3 className="text-black" style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}>PROGRESS</h3>
      </div>

      <div className="space-y-4 max-h-[400px] overflow-y-auto">
        {participants.map(user => {
          const progress = calculateProgress(user.id);
          const todayCompletion = getTodayCompletion(user.id);
          const isCurrentUser = user.id === currentUser.id;

          return (
            <div 
              key={user.id}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border-3 border-white/30" 
              style={{ border: '3px solid rgba(255,255,255,0.3)' }}
            >
              <div className="flex items-center gap-3 mb-3">
                <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={40} />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-white" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                      {isCurrentUser ? 'YOU' : user.username}
                    </p>
                    {progress === 100 && (
                      <Award className="w-4 h-4 text-yellow-300" />
                    )}
                  </div>
                  <p className="text-white/80" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                    {Math.round(progress)}% Complete
                  </p>
                </div>
              </div>
              
              <div className="mb-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-white/90" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '11px' }}>Overall</span>
                  <span className="text-white" style={{ fontFamily: 'var(--font-pixel)', fontSize: '11px' }}>{Math.round(progress)}%</span>
                </div>
                <div className="w-full bg-white/20 rounded-full h-3" style={{ border: '2px solid rgba(255,255,255,0.4)' }}>
                  <div 
                    className="bg-gradient-to-r from-yellow-300 to-pink-300 h-full rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between bg-white/10 rounded-lg p-2" style={{ border: '2px solid rgba(255,255,255,0.2)' }}>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-yellow-300" />
                  <span className="text-white/90" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '11px' }}>Today</span>
                </div>
                <span className="text-white" style={{ fontFamily: 'var(--font-pixel)', fontSize: '11px' }}>
                  {todayCompletion.completed}/{todayCompletion.total}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}