import { useState, useRef, useEffect } from 'react';
import { User, Goal, WhiteboardEntry, HistoryData } from '../types';
import { Plus, Image as ImageIcon, X, Pencil, Trash2, Eraser } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import PixelIcon from './PixelIcon';
import * as storage from '../utils/storage';

interface WhiteboardBentoProps {
  currentUser: User;
  goal: Goal;
  setGoal: (goal: Goal) => void;
  historyData: HistoryData;
  setHistoryData: (data: HistoryData) => void;
}

interface StickyNote extends WhiteboardEntry {
  position?: { x: number; y: number };
}

export default function WhiteboardBento({ currentUser, goal, setGoal, historyData, setHistoryData }: WhiteboardBentoProps) {
  const [entries, setEntries] = useState<StickyNote[]>([]);
  const [newText, setNewText] = useState('');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawColor, setDrawColor] = useState('#000000');
  const [isErasing, setIsErasing] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [drawHistory, setDrawHistory] = useState<ImageData[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const todayEntries = entries.filter(entry => entry.day === goal.currentDay);

  // Load whiteboard entries from goal
  useEffect(() => {
    if (goal.whiteboardEntries) {
      console.log('🖼️ WhiteboardBento: Entries updated from goal');
      console.log('   Total entries:', goal.whiteboardEntries.length);
      console.log('   Today\'s entries:', goal.whiteboardEntries.filter(e => e.day === goal.currentDay).length);
      setEntries(goal.whiteboardEntries);
    }
  }, [goal.whiteboardEntries, goal.id, goal.updatedAt]); // Watch for goal updates

  // Load canvas drawing from goal when day changes
  useEffect(() => {
    console.log('🎨 WhiteboardBento: Canvas loading for day', goal.currentDay);
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size first
    if (canvas.width === 0 || canvas.height === 0) {
      setTimeout(() => {
        if (canvas.offsetWidth > 0 && canvas.offsetHeight > 0) {
          canvas.width = canvas.offsetWidth;
          canvas.height = canvas.offsetHeight;
          loadCanvasForCurrentDay();
        }
      }, 100);
      return;
    }
    
    loadCanvasForCurrentDay();
  }, [goal.currentDay, goal.id]); // Removed goal.canvasDrawings dependency

  const loadCanvasForCurrentDay = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // White background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Load saved drawing for current day from separate storage
    try {
      const dataUrl = await storage.getCanvas(goal.id, goal.currentDay);
      if (dataUrl) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0);
          saveDrawingState();
        };
        img.src = dataUrl;
      } else {
        saveDrawingState();
      }
    } catch (error) {
      console.error('Failed to load canvas:', error);
      saveDrawingState();
    }
  };

  const saveDrawingState = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Check if canvas has valid dimensions
    if (canvas.width === 0 || canvas.height === 0) return;
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setDrawHistory(prev => [...prev, imageData]);
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Set composite operation based on mode
    if (isErasing) {
      ctx.globalCompositeOperation = 'destination-out';
    } else {
      ctx.globalCompositeOperation = 'source-over';
    }
    
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    
    if (isErasing) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 20; // Larger eraser size
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = drawColor;
      ctx.lineWidth = 3;
    }
    
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
      saveDrawingState();
      saveCanvasToGoal();
    }
  };

  const saveCanvasToGoal = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Reduce quality to save space - use 0.6 quality JPEG instead of PNG
    const dataUrl = canvas.toDataURL('image/jpeg', 0.6);

    try {
      // Save canvas to separate storage (not in goal object)
      await storage.saveCanvas(goal.id, goal.currentDay, dataUrl);
      console.log('✅ Canvas drawing saved to cloud');
    } catch (error) {
      console.error('❌ Failed to save canvas:', error);
      // Show user-friendly error
      alert('Failed to save canvas drawing. Please try again.');
    }
  };

  const undoDrawing = () => {
    if (drawHistory.length <= 1) return; // Keep at least the initial state
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Remove the last state
    const newHistory = [...drawHistory];
    newHistory.pop();
    setDrawHistory(newHistory);
    
    // Restore the previous state
    const previousState = newHistory[newHistory.length - 1];
    if (previousState) {
      ctx.putImageData(previousState, 0, 0);
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Clear history and save new state
    setDrawHistory([]);
    saveDrawingState();
  };

  const handleAddText = async () => {
    if (!newText.trim()) return;

    const entry: StickyNote = {
      id: Date.now().toString(),
      content: newText,
      type: 'text',
      createdBy: currentUser.id,
      createdAt: new Date().toISOString(),
      day: goal.currentDay,
      position: { x: 20, y: 20 },
    };

    const updatedEntries = [...entries, entry];
    setEntries(updatedEntries);
    setNewText('');
    setShowAddMenu(false);

    // Save to goal
    const updatedGoal = {
      ...goal,
      whiteboardEntries: updatedEntries,
    };

    setGoal(updatedGoal);

    setHistoryData({
      ...historyData,
      whiteboards: [...historyData.whiteboards, entry],
    });

    try {
      await storage.updateGoal(updatedGoal);
      console.log('✅ Sticky note saved to cloud');
    } catch (error) {
      console.error('❌ Failed to save sticky note:', error);
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    const updatedEntries = entries.filter(e => e.id !== entryId);
    setEntries(updatedEntries);
    
    // Save to goal
    const updatedGoal = {
      ...goal,
      whiteboardEntries: updatedEntries,
    };

    setGoal(updatedGoal);

    try {
      await storage.updateGoal(updatedGoal);
      console.log('✅ Sticky note deleted from cloud');
    } catch (error) {
      console.error('❌ Failed to delete sticky note:', error);
    }
  };

  const handleClearBoard = async () => {
    const updatedHistory = {
      ...historyData,
      whiteboards: [...historyData.whiteboards, ...todayEntries],
    };
    setHistoryData(updatedHistory);
    
    const updatedEntries = entries.filter(e => e.day !== goal.currentDay);
    setEntries(updatedEntries);
    
    // Save to goal
    const updatedGoal = {
      ...goal,
      whiteboardEntries: updatedEntries,
    };

    setGoal(updatedGoal);
    
    clearCanvas();

    try {
      // Delete canvas from separate storage
      await storage.deleteCanvas(goal.id, goal.currentDay);
      await storage.updateGoal(updatedGoal);
      console.log('✅ Whiteboard cleared and saved to cloud');
    } catch (error) {
      console.error('❌ Failed to clear whiteboard:', error);
    }
  };

  // Dragging handlers
  const handleMouseDown = (e: React.MouseEvent, entryId: string, currentX: number, currentY: number) => {
    e.preventDefault();
    setDraggingId(entryId);
    setDragOffset({
      x: e.clientX - currentX,
      y: e.clientY - currentY,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingId) return;
    
    setEntries(entries.map(entry => {
      if (entry.id === draggingId) {
        return {
          ...entry,
          position: {
            x: e.clientX - dragOffset.x,
            y: e.clientY - dragOffset.y,
          },
        };
      }
      return entry;
    }));
  };

  const handleMouseUp = () => {
    if (draggingId) {
      // Save updated positions to goal
      setGoal({
        ...goal,
        whiteboardEntries: entries,
      });
    }
    setDraggingId(null);
  };

  const colors = ['#000000', '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE'];

  return (
    <div className="rounded-2xl p-6 shadow-2xl h-full flex flex-col relative overflow-hidden" style={{
      background: '#FFFFFF',
      border: '6px solid #000',
      boxShadow: '12px 12px 0 rgba(0,0,0,0.3)'
    }}>
      
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <PixelIcon type="pen" size={28} className="text-black" />
          <h3 className="text-black" style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px', textShadow: '2px 2px 0 rgba(0,0,0,0.1)' }}>WHITEBOARD</h3>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsErasing(!isErasing)}
            className={`px-3 py-2 rounded-lg text-white text-sm flex items-center gap-2 transition-all transform hover:scale-105 ${
              isErasing ? 'bg-orange-500 hover:bg-orange-600 ring-4 ring-orange-300' : 'bg-gray-400 hover:bg-gray-500'
            }`}
            style={{ fontFamily: 'var(--font-pixel)', border: '3px solid #000', fontSize: '12px' }}
            title={isErasing ? 'Eraser Mode ON' : 'Click to use Eraser'}
          >
            <Eraser className="w-4 h-4" />
            {isErasing ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={undoDrawing}
            disabled={drawHistory.length <= 1}
            className="px-3 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white text-sm flex items-center gap-2 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ fontFamily: 'var(--font-pixel)', border: '3px solid #000', fontSize: '12px' }}
            title="Undo my drawing"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={clearCanvas}
            className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-black text-sm flex items-center gap-2 transition-all transform hover:scale-105"
            style={{ fontFamily: 'var(--font-pixel)', border: '3px solid #000', fontSize: '12px' }}
            title="Clear drawing"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleClearBoard}
            className="px-3 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white text-sm flex items-center gap-2 transition-all transform hover:scale-105"
            style={{ fontFamily: 'var(--font-pixel)', border: '3px solid #000', fontSize: '12px' }}
            title="Clear all (saves to history)"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Drawing Color Palette */}
      <div className="flex gap-2 mb-3 items-center">
        <span className="text-black" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
          {isErasing ? 'ERASING' : 'COLOR:'}
        </span>
        {colors.map(color => (
          <button
            key={color}
            onClick={() => {
              setDrawColor(color);
              setIsErasing(false); // Switch back to draw mode when selecting color
            }}
            disabled={isErasing}
            className={`w-8 h-8 rounded-lg transition-transform hover:scale-110 ${
              drawColor === color && !isErasing ? 'ring-4 ring-black' : ''
            } ${isErasing ? 'opacity-50 cursor-not-allowed' : ''}`}
            style={{ 
              backgroundColor: color,
              border: '3px solid #000'
            }}
          />
        ))}
      </div>

      {/* Drawing Canvas */}
      <div 
        className="flex-1 rounded-xl mb-4 overflow-hidden relative"
        style={{
          background: '#FFFFFF',
          border: '4px solid #000',
          minHeight: '400px'
        }}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          className="absolute inset-0 w-full h-full cursor-crosshair"
          style={{ imageRendering: 'pixelated' }}
        />
        
        {/* Sticky Notes Layer - DRAGGABLE */}
        {todayEntries.map(entry => (
          <div 
            key={entry.id} 
            className="absolute cursor-move"
            style={{
              left: `${entry.position?.x || 20}px`,
              top: `${entry.position?.y || 20}px`,
              zIndex: draggingId === entry.id ? 50 : 10,
            }}
            onMouseDown={(e) => handleMouseDown(e, entry.id, entry.position?.x || 20, entry.position?.y || 20)}
          >
            {entry.type === 'text' ? (
              <div className="relative group">
                <div 
                  className="p-4 rounded-lg shadow-lg transform hover:scale-105 transition-all select-none"
                  style={{
                    background: '#FFF59D',
                    border: '3px solid #000',
                    maxWidth: '200px',
                    fontFamily: 'var(--font-pixel-large)',
                    fontSize: '14px',
                    cursor: 'move',
                  }}
                >
                  {entry.content}
                </div>
                <button
                  onClick={() => handleDeleteEntry(entry.id)}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="absolute -top-2 -right-2 p-1 bg-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ border: '2px solid #000' }}
                >
                  <Trash2 className="w-3 h-3 text-white" />
                </button>
              </div>
            ) : (
              <div className="relative group">
                <ImageWithFallback
                  src={entry.imageUrl!}
                  alt="Whiteboard image"
                  className="rounded-lg shadow-lg max-w-[200px] max-h-[200px] object-cover"
                  style={{ border: '3px solid #000', cursor: 'move' }}
                />
                <button
                  onClick={() => handleDeleteEntry(entry.id)}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="absolute -top-2 -right-2 p-1 bg-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ border: '2px solid #000' }}
                >
                  <Trash2 className="w-3 h-3 text-white" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add Menu */}
      {!showAddMenu && (
        <button
          onClick={() => setShowAddMenu(true)}
          className="w-full px-4 py-3 rounded-xl text-white flex items-center justify-center gap-2 transition-all shadow-lg transform hover:scale-105"
          style={{
            background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
            fontFamily: 'var(--font-pixel)',
            border: '4px solid #000',
            fontSize: '14px'
          }}
        >
          <Plus className="w-5 h-5" />
          ADD STICKY NOTE
        </button>
      )}

      {showAddMenu && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddText()}
              placeholder="Type sticky note..."
              className="flex-1 px-4 py-3 rounded-lg outline-none"
              style={{ 
                fontFamily: 'var(--font-pixel-large)',
                fontSize: '14px',
                border: '3px solid #000'
              }}
            />
            <button
              onClick={handleAddText}
              className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-all transform hover:scale-105"
              style={{ 
                fontFamily: 'var(--font-pixel)',
                border: '3px solid #000',
                fontSize: '14px'
              }}
            >
              ADD
            </button>
          </div>
          <button
            onClick={() => setShowAddMenu(false)}
            className="text-sm text-gray-600 hover:text-gray-800"
            style={{ fontFamily: 'var(--font-pixel-large)' }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}