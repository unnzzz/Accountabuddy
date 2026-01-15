import { useState } from 'react';
import { User, Goal, HistoryData } from '../types';
import { Calendar, BookOpen, PenTool, CheckCircle2 } from 'lucide-react';
import CatDoodle from './CatDoodle';

interface HistoryTabProps {
  historyData: HistoryData;
  users: User[];
  goal: Goal;
}

export default function HistoryTab({ historyData, users, goal }: HistoryTabProps) {
  const [selectedDay, setSelectedDay] = useState<number>(1);

  const getUserById = (userId: string) => users.find(u => u.id === userId);

  const getDataForDay = (day: number) => {
    return {
      whiteboards: historyData.whiteboards.filter(w => w.day === day),
      diaries: historyData.diaries.filter(d => d.day === day),
      tasks: goal.tasks.filter(t => t.day === day),
    };
  };

  const dayData = getDataForDay(selectedDay);
  const maxDay = Math.max(...goal.tasks.map(t => t.day), goal.currentDay);
  const days = Array.from({ length: maxDay }, (_, i) => i + 1);

  return (
    <div className="space-y-6">
      {/* Day Selector */}
      <div className="bg-white rounded-3xl p-6 shadow-xl" style={{ border: '4px solid #000' }}>
        <h3 className="mb-4 flex items-center gap-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>
          <Calendar className="w-6 h-6" />
          Select Day
        </h3>
        <div className="flex flex-wrap gap-2">
          {days.map(day => (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`px-6 py-3 rounded-xl transition-all ${
                selectedDay === day
                  ? 'bg-purple-500 text-white shadow-lg'
                  : 'bg-gray-100 hover:bg-gray-200'
              }`}
              style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', border: '3px solid #000' }}
            >
              Day {day}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Whiteboard History */}
        <div className="bg-gradient-to-br from-pink-400 to-rose-500 rounded-3xl p-6 shadow-xl" style={{ border: '4px solid #000' }}>
          <h3 className="text-white mb-4 flex items-center gap-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>
            <PenTool className="w-6 h-6" />
            Whiteboard - Day {selectedDay}
          </h3>
          <div className="bg-white rounded-2xl p-4 max-h-96 overflow-y-auto" style={{ border: '3px solid #000' }}>
            {dayData.whiteboards.length === 0 ? (
              <p className="text-gray-400 text-center py-8" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>No whiteboard entries for this day</p>
            ) : (
              <div className="space-y-3">
                {dayData.whiteboards.map(entry => {
                  const user = getUserById(entry.createdBy);
                  return (
                    <div key={entry.id} className="bg-yellow-100 rounded-xl p-4 border-2 border-yellow-300">
                      <div className="flex items-center gap-2 mb-2">
                        {user && <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={24} />}
                        <span className="text-sm text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>{user?.username}</span>
                      </div>
                      {entry.type === 'text' ? (
                        <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>{entry.content}</p>
                      ) : (
                        <img src={entry.imageUrl} alt="Whiteboard" className="w-full h-32 object-cover rounded-lg" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Tasks History */}
        <div className="bg-gradient-to-br from-blue-400 to-cyan-500 rounded-3xl p-6 shadow-xl" style={{ border: '4px solid #000' }}>
          <h3 className="text-white mb-4 flex items-center gap-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>
            <CheckCircle2 className="w-6 h-6" />
            Tasks - Day {selectedDay}
          </h3>
          <div className="bg-white rounded-2xl p-4 max-h-96 overflow-y-auto" style={{ border: '3px solid #000' }}>
            {dayData.tasks.length === 0 ? (
              <p className="text-gray-400 text-center py-8" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>No tasks for this day</p>
            ) : (
              <div className="space-y-3">
                {dayData.tasks.map(task => (
                  <div key={task.id} className="border-2 border-gray-200 rounded-xl p-4">
                    <p className="mb-3" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>{task.name}</p>
                    <div className="space-y-2">
                      {Object.entries(task.completed).map(([userId, completed]) => {
                        const user = getUserById(userId);
                        return (
                          <div key={userId} className="flex items-center gap-2">
                            {user && <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={24} />}
                            <span className="flex-1 text-sm" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>{user?.username}</span>
                            {completed ? (
                              <CheckCircle2 className="w-5 h-5 text-green-500" />
                            ) : (
                              <span className="text-sm text-gray-400" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>Not completed</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Diary History */}
        <div className="md:col-span-2 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-3xl p-6 shadow-xl" style={{ border: '4px solid #000' }}>
          <h3 className="text-white mb-4 flex items-center gap-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '18px' }}>
            <BookOpen className="w-6 h-6" />
            Diary Entries - Day {selectedDay}
          </h3>
          <div className="grid md:grid-cols-2 gap-4">
            {users.map(user => {
              const userDiary = dayData.diaries.find(d => d.userId === user.id);
              return (
                <div key={user.id} className="bg-white rounded-2xl p-6 border-2 border-gray-200">
                  <div className="flex items-center gap-2 mb-4">
                    <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={40} />
                    <h4 style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}>{user.username}'s Entry</h4>
                  </div>
                  {userDiary ? (
                    <div>
                      <p className="whitespace-pre-wrap mb-4" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', lineHeight: '1.8' }} dangerouslySetInnerHTML={{ __html: userDiary.content }} />
                      {userDiary.comments.length > 0 && (
                        <div className="pt-4 border-t-2 border-gray-200">
                          <p className="text-sm text-gray-600 mb-2" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>Comments:</p>
                          <div className="space-y-2">
                            {userDiary.comments.map(comment => (
                              <div key={comment.id} className="bg-purple-50 rounded-lg p-2 text-sm">
                                <p className="text-purple-700" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>{comment.content}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-400 text-center py-8" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>No entry for this day</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}