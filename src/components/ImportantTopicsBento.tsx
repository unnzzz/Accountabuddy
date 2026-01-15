import { useState } from 'react';
import { User, Goal, ImportantTopic } from '../types';
import { Plus, Trash2 } from 'lucide-react';
import PixelIcon from './PixelIcon';

interface ImportantTopicsBentoProps {
  currentUser: User;
  goal: Goal;
  setGoal: (goal: Goal) => void;
}

export default function ImportantTopicsBento({ currentUser, goal, setGoal }: ImportantTopicsBentoProps) {
  const [newTopic, setNewTopic] = useState('');

  const handleAddTopic = () => {
    if (!newTopic.trim()) return;

    const topic: ImportantTopic = {
      id: Date.now().toString(),
      content: newTopic,
      createdBy: currentUser.id,
      createdAt: new Date().toISOString(),
    };

    setGoal({
      ...goal,
      importantTopics: [...goal.importantTopics, topic],
    });

    setNewTopic('');
  };

  const handleDeleteTopic = (topicId: string) => {
    setGoal({
      ...goal,
      importantTopics: goal.importantTopics.filter(t => t.id !== topicId),
    });
  };

  return (
    <div className="rounded-2xl p-6 shadow-2xl h-full flex flex-col relative overflow-hidden" style={{
      background: 'linear-gradient(135deg, #FCD34D 0%, #F59E0B 100%)',
      border: '6px solid #000',
      boxShadow: '12px 12px 0 rgba(0,0,0,0.3)'
    }}>
      
      <div className="flex items-center gap-2 mb-6">
        <PixelIcon type="star" size={28} className="text-black" />
        <h3 className="text-black" style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}>IMPORTANT</h3>
      </div>

      <div className="flex-1 overflow-y-auto mb-4">
        {goal.importantTopics.length === 0 ? (
          <div className="bg-white/30 rounded-xl p-6 text-center backdrop-blur-sm" style={{ border: '3px solid #fff' }}>
            <p className="text-white" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>Add topics below!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {goal.importantTopics.map(topic => (
              <div
                key={topic.id}
                className="bg-white/95 rounded-xl p-4 flex items-start gap-3 group hover:shadow-xl transition-all transform hover:scale-[1.02] backdrop-blur-sm"
                style={{ border: '3px solid #000' }}
              >
                <PixelIcon type="star" size={20} className="text-yellow-500 flex-shrink-0 mt-1" />
                <p className="flex-1" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>{topic.content}</p>
                <button
                  onClick={() => handleDeleteTopic(topic.id)}
                  className="p-2 rounded-lg hover:bg-red-100 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newTopic}
          onChange={(e) => setNewTopic(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleAddTopic()}
          placeholder="Add topic..."
          className="flex-1 px-4 py-3 rounded-lg outline-none"
          style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', border: '3px solid #000' }}
        />
        <button
          onClick={handleAddTopic}
          className="px-6 py-3 bg-white/50 hover:bg-white/70 rounded-lg transition-all flex items-center gap-2 backdrop-blur-sm transform hover:scale-105"
          style={{ fontFamily: 'var(--font-pixel)', border: '3px solid #000', fontSize: '16px' }}
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}