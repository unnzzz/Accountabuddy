import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Resizable } from 're-resizable';
import { User, Goal, DiaryEntry, DiaryComment, HistoryData } from '../types';
import { 
  MessageCircle, Send, X, Bold, Italic, Underline, Type, Palette,
  Image as ImageIcon, Square, Circle, Triangle, Pencil, Trash2, 
  Heading1, Heading2, AlignLeft, AlignCenter, AlignRight
} from 'lucide-react';
import CatDoodle from './CatDoodle';
import PixelIcon from './PixelIcon';
import { ImageWithFallback } from './figma/ImageWithFallback';
import * as storage from '../utils/storage';

interface DiaryBentoProps {
  currentUser: User;
  partner?: User;
  goal: Goal;
  historyData: HistoryData;
  setHistoryData: (data: HistoryData) => void;
  isPartnerDiary: boolean;
  setGoal: (goal: Goal) => void;
}

interface TextSelection {
  text: string;
  start: number;
  end: number;
}

export default function DiaryBento({ currentUser, partner, goal, historyData, setHistoryData, isPartnerDiary, setGoal }: DiaryBentoProps) {
  const [diaryContent, setDiaryContent] = useState('');
  const [selectedText, setSelectedText] = useState<TextSelection | null>(null);
  const [commentText, setCommentText] = useState('');
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [commentPosition, setCommentPosition] = useState<{ x: number; y: number } | null>(null);
  const [expandedCommentId, setExpandedCommentId] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [currentTool, setCurrentTool] = useState<'text' | 'draw' | 'shape' | 'comment'>('text');
  const [selectedShape, setSelectedShape] = useState<'circle' | 'square' | 'triangle'>('square');
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawColor, setDrawColor] = useState('#000000');
  const [currentFontSize, setCurrentFontSize] = useState('3');
  const [currentTextColor, setCurrentTextColor] = useState('#000000');
  const [shapeFill, setShapeFill] = useState(true);
  const [shapeMode, setShapeMode] = useState<'circle' | 'square' | 'triangle' | null>(null);
  const [savedRange, setSavedRange] = useState<Range | null>(null);
  const [drawingLayers, setDrawingLayers] = useState<Array<{url: string, zIndex: number}>>([]);
  const [drawBehind, setDrawBehind] = useState(true); // Draw behind text by default
  
  const editorRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const targetUserId = isPartnerDiary ? (partner?.id || '') : currentUser.id;
  
  // Get diary from goal object instead of historyData
  const diary = (goal.diaryEntries || []).find(
    d => d.userId === targetUserId && d.day === goal.currentDay
  );

  // Get current day's task for the header
  const getCurrentTask = () => {
    if (!goal.aiTasks || goal.aiTasks.length === 0) return null;
    // Get all tasks for the current day
    return goal.aiTasks.filter(task => task.day === goal.currentDay);
  };

  const currentTasks = getCurrentTask();

  // Initialize content when diary exists
  useEffect(() => {
    if (diary && !isPartnerDiary && editorRef.current) {
      editorRef.current.innerHTML = diary.content;
    }
  }, [diary?.id, focusMode]); // Re-run when focus mode opens

  // Initialize canvas size when in draw mode
  useEffect(() => {
    if (currentTool === 'draw' && canvasRef.current && editorContainerRef.current) {
      const container = editorContainerRef.current;
      canvasRef.current.width = container.offsetWidth;
      canvasRef.current.height = container.offsetHeight;
    }
  }, [currentTool, focusMode]);

  // Auto-save function
  const autoSaveDiary = async (content: string) => {
    if (isPartnerDiary) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      if (!content.trim()) return;
      
      setIsSaving(true);
      
      const newEntry: DiaryEntry = {
        id: diary?.id || Date.now().toString(),
        content: content,
        userId: currentUser.id,
        day: goal.currentDay,
        date: new Date().toLocaleDateString(),
        comments: diary?.comments || [],
      };

      // Update local historyData for backward compatibility
      const updatedDiaries = [...historyData.diaries.filter(d => 
        !(d.userId === currentUser.id && d.day === goal.currentDay)
      ), newEntry];

      setHistoryData({
        ...historyData,
        diaries: updatedDiaries,
      });

      // Update goal object and sync to Supabase
      const updatedGoalDiaries = [...(goal.diaryEntries || []).filter(d => 
        !(d.userId === currentUser.id && d.day === goal.currentDay)
      ), newEntry];

      const updatedGoal = {
        ...goal,
        diaryEntries: updatedGoalDiaries,
      };

      try {
        await storage.updateGoal(updatedGoal);
        setGoal(updatedGoal);
        console.log('✅ Diary saved to cloud');
      } catch (error) {
        console.error('❌ Failed to save diary:', error);
      }

      setTimeout(() => setIsSaving(false), 800);
    }, 2000);
  };

  // Handle text selection for comments (partner's diary only)
  const handleTextSelect = () => {
    if (!isPartnerDiary) return;
    
    const selection = window.getSelection();
    if (selection && selection.toString().trim()) {
      const text = selection.toString();
      setSelectedText({
        text,
        start: selection.anchorOffset,
        end: selection.focusOffset
      });
      setShowCommentBox(true);
    }
  };

  const handleAddComment = () => {
    if (!commentText.trim() || !diary) return;
    if (!commentPosition && !selectedText) return;

    const newComment: DiaryComment = {
      id: Date.now().toString(),
      lineIndex: 0,
      content: commentText,
      userId: currentUser.id,
      createdAt: new Date().toISOString(),
      position: commentPosition || { x: 0, y: 0 },
      selectedText: selectedText?.text,
    };

    const updatedDiaries = historyData.diaries.map(d => {
      if (d.id === diary.id) {
        return {
          ...d,
          comments: [...d.comments, newComment],
        };
      }
      return d;
    });

    setHistoryData({
      ...historyData,
      diaries: updatedDiaries,
    });

    setCommentText('');
    setSelectedText(null);
    setShowCommentBox(false);
    setCommentPosition(null);
    setCurrentTool('text');
  };

  // Handle click to place comment
  const handleCommentClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (currentTool !== 'comment' || !editorContainerRef.current) return;
    
    e.preventDefault();
    const rect = editorContainerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setCommentPosition({ x, y });
    setShowCommentBox(true);
  };

  // Formatting functions
  const formatText = (command: string, value?: string) => {
    // Focus the editor first
    editorRef.current?.focus();
    
    document.execCommand(command, false, value);
    
    // Don't auto-save immediately, let the user continue typing
    setTimeout(() => {
      if (editorRef.current) {
        autoSaveDiary(editorRef.current.innerHTML);
      }
    }, 100);
  };

  // Handle editor input with formatting preservation
  const handleEditorInput = () => {
    if (!editorRef.current) return;
    
    const content = editorRef.current.innerHTML;
    autoSaveDiary(content);
  };

  // Canvas drawing functions
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (currentTool !== 'draw') return;
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || currentTool !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = drawColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  // Function to save drawing when switching back to text mode
  const finishDrawing = () => {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (!ctx) return;
      
      // Check if canvas has any content
      const imageData = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
      const hasContent = imageData.data.some(channel => channel !== 0);
      
      if (hasContent) {
        const dataUrl = canvasRef.current.toDataURL();
        
        // Add drawing as a layer (behind or in front of text)
        const zIndex = drawBehind ? 0 : 100;
        setDrawingLayers(prev => [...prev, { url: dataUrl, zIndex }]);
        
        // Clear canvas
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  // Insert shape
  const createShape = (shape: 'circle' | 'square' | 'triangle', fill: boolean) => {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = drawColor;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;

    switch(shape) {
      case 'circle':
        ctx.beginPath();
        ctx.arc(50, 50, 40, 0, Math.PI * 2);
        if (fill) ctx.fill();
        ctx.stroke();
        break;
      case 'square':
        if (fill) ctx.fillRect(10, 10, 80, 80);
        ctx.strokeRect(10, 10, 80, 80);
        break;
      case 'triangle':
        ctx.beginPath();
        ctx.moveTo(50, 10);
        ctx.lineTo(90, 90);
        ctx.lineTo(10, 90);
        ctx.closePath();
        if (fill) ctx.fill();
        ctx.stroke();
        break;
    }

    const img = document.createElement('img');
    img.src = canvas.toDataURL();
    img.style.width = '100px';
    img.style.height = '100px';
    img.style.display = 'inline-block';
    img.style.margin = '5px';
    
    return img;
  };

  // Insert image with resize capability
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const imgSrc = event.target?.result as string;
      
      if (editorRef.current) {
        // Create a wrapper div with resize handle
        const wrapper = document.createElement('div');
        wrapper.className = 'image-resizable-wrapper';
        wrapper.style.cssText = `
          display: inline-block;
          position: relative;
          margin: 10px 5px;
          border: 2px dashed #7C3AED;
          padding: 4px;
          cursor: move;
          max-width: 100%;
          resize: both;
          overflow: hidden;
        `;
        wrapper.contentEditable = 'false';
        
        // Prevent any default drag/click behaviors on wrapper
        wrapper.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
        };
        wrapper.ondragstart = (e) => {
          e.preventDefault();
        };
        
        const img = document.createElement('img');
        img.src = imgSrc;
        img.style.cssText = `
          width: 100%;
          height: 100%;
          object-fit: contain;
          display: block;
          pointer-events: none;
          user-select: none;
        `;
        
        // Prevent image from being draggable
        img.draggable = false;
        
        // Add resize handle
        const resizeHandle = document.createElement('div');
        resizeHandle.className = 'resize-handle';
        resizeHandle.style.cssText = `
          position: absolute;
          bottom: 0;
          right: 0;
          width: 20px;
          height: 20px;
          background: #7C3AED;
          border: 2px solid #000;
          border-radius: 4px;
          cursor: nwse-resize;
          z-index: 10;
        `;
        
        // Add delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.innerHTML = '✕';
        deleteBtn.className = 'delete-img-btn';
        deleteBtn.style.cssText = `
          position: absolute;
          top: -10px;
          right: -10px;
          width: 24px;
          height: 24px;
          background: #EF4444;
          color: white;
          border: 2px solid #000;
          border-radius: 50%;
          cursor: pointer;
          font-family: var(--font-pixel-large);
          font-size: 14px;
          line-height: 1;
          z-index: 10;
          display: none;
        `;
        deleteBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          wrapper.remove();
          if (editorRef.current) {
            autoSaveDiary(editorRef.current.innerHTML);
          }
        };
        
        // Show delete button on hover
        wrapper.onmouseenter = () => {
          deleteBtn.style.display = 'block';
        };
        wrapper.onmouseleave = () => {
          deleteBtn.style.display = 'none';
        };
        
        // Set initial size
        wrapper.style.width = '300px';
        wrapper.style.height = 'auto';
        wrapper.style.minWidth = '100px';
        wrapper.style.minHeight = '100px';
        
        // Resize functionality
        let isResizing = false;
        let startX = 0;
        let startY = 0;
        let startWidth = 0;
        let startHeight = 0;
        
        resizeHandle.onmousedown = (e) => {
          e.preventDefault();
          e.stopPropagation();
          isResizing = true;
          startX = e.clientX;
          startY = e.clientY;
          startWidth = wrapper.offsetWidth;
          startHeight = wrapper.offsetHeight;
          
          const onMouseMove = (e: MouseEvent) => {
            if (!isResizing) return;
            e.preventDefault();
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            const newWidth = Math.max(100, startWidth + deltaX);
            const newHeight = Math.max(100, startHeight + deltaY);
            
            wrapper.style.width = newWidth + 'px';
            wrapper.style.height = newHeight + 'px';
          };
          
          const onMouseUp = (e: MouseEvent) => {
            e.preventDefault();
            isResizing = false;
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            if (editorRef.current) {
              autoSaveDiary(editorRef.current.innerHTML);
            }
          };
          
          document.addEventListener('mousemove', onMouseMove);
          document.addEventListener('mouseup', onMouseUp);
        };
        
        wrapper.appendChild(img);
        wrapper.appendChild(resizeHandle);
        wrapper.appendChild(deleteBtn);
        
        editorRef.current.appendChild(wrapper);
        autoSaveDiary(editorRef.current.innerHTML);
      }
    };
    reader.readAsDataURL(file);
    
    // Reset file input so same file can be uploaded again
    e.target.value = '';
  };

  // Toolbar Component
  const EditorToolbar = () => (
    <div className="bg-white/95 rounded-xl p-3 mb-4 flex flex-wrap gap-2 items-center" style={{ border: '3px solid #000' }}>
      {/* Text Formatting */}
      <div className="flex gap-1 border-r-2 border-gray-300 pr-2">
        <button
          onClick={() => formatText('bold')}
          className="p-2 hover:bg-purple-100 rounded transition-colors"
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          onClick={() => formatText('italic')}
          className="p-2 hover:bg-purple-100 rounded transition-colors"
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          onClick={() => formatText('underline')}
          className="p-2 hover:bg-purple-100 rounded transition-colors"
          title="Underline"
        >
          <Underline className="w-4 h-4" />
        </button>
      </div>

      {/* Headings */}
      <div className="flex gap-1 border-r-2 border-gray-300 pr-2">
        <button
          onClick={() => formatText('formatBlock', 'h1')}
          className="p-2 hover:bg-purple-100 rounded transition-colors"
          title="Heading 1"
        >
          <Heading1 className="w-4 h-4" />
        </button>
        <button
          onClick={() => formatText('formatBlock', 'h2')}
          className="p-2 hover:bg-purple-100 rounded transition-colors"
          title="Heading 2"
        >
          <Heading2 className="w-4 h-4" />
        </button>
      </div>

      {/* Alignment */}
      <div className="flex gap-1 border-r-2 border-gray-300 pr-2">
        <button
          onClick={() => formatText('justifyLeft')}
          className="p-2 hover:bg-purple-100 rounded transition-colors"
          title="Align Left"
        >
          <AlignLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => formatText('justifyCenter')}
          className="p-2 hover:bg-purple-100 rounded transition-colors"
          title="Align Center"
        >
          <AlignCenter className="w-4 h-4" />
        </button>
        <button
          onClick={() => formatText('justifyRight')}
          className="p-2 hover:bg-purple-100 rounded transition-colors"
          title="Align Right"
        >
          <AlignRight className="w-4 h-4" />
        </button>
      </div>

      {/* Font Size */}
      <div className="border-r-2 border-gray-300 pr-2">
        <select 
          onChange={(e) => {
            formatText('fontSize', e.target.value);
            setCurrentFontSize(e.target.value);
          }}
          defaultValue="3"
          className="px-2 py-1 rounded border-2 border-black text-sm"
          style={{ fontFamily: 'var(--font-pixel-large)' }}
        >
          <option value="1">Small</option>
          <option value="3">Normal</option>
          <option value="5">Large</option>
          <option value="7">Huge</option>
        </select>
      </div>

      {/* Color Picker */}
      <div className="flex items-center gap-2 border-r-2 border-gray-300 pr-2">
        <Palette className="w-4 h-4" />
        <input
          type="color"
          onChange={(e) => {
            formatText('foreColor', e.target.value);
            setCurrentTextColor(e.target.value);
          }}
          className="w-8 h-8 rounded cursor-pointer"
          title="Text Color"
        />
      </div>

      {/* Image Upload */}
      <div className="border-r-2 border-gray-300 pr-2">
        <label className="p-2 hover:bg-purple-100 rounded transition-colors cursor-pointer flex items-center">
          <ImageIcon className="w-4 h-4" />
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </label>
      </div>

      {/* Shapes */}
      <div className="flex gap-1 border-r-2 border-gray-300 pr-2">
        <button
          onClick={() => {
            setShapeMode('square');
            setSelectedShape('square');
          }}
          className={`p-2 rounded transition-colors ${shapeMode === 'square' ? 'bg-pink-200' : 'hover:bg-purple-100'}`}
          title="Insert Square (Click to place)"
        >
          <Square className="w-4 h-4" />
        </button>
        <button
          onClick={() => {
            setShapeMode('circle');
            setSelectedShape('circle');
          }}
          className={`p-2 rounded transition-colors ${shapeMode === 'circle' ? 'bg-pink-200' : 'hover:bg-purple-100'}`}
          title="Insert Circle (Click to place)"
        >
          <Circle className="w-4 h-4" />
        </button>
        <button
          onClick={() => {
            setShapeMode('triangle');
            setSelectedShape('triangle');
          }}
          className={`p-2 rounded transition-colors ${shapeMode === 'triangle' ? 'bg-pink-200' : 'hover:bg-purple-100'}`}
          title="Insert Triangle (Click to place)"
        >
          <Triangle className="w-4 h-4" />
        </button>
        <button
          onClick={() => setShapeFill(!shapeFill)}
          className={`p-2 rounded transition-colors ${shapeFill ? 'bg-purple-200' : 'bg-white'}`}
          title={shapeFill ? "Filled shapes" : "Outline only"}
        >
          <div className="w-4 h-4 flex items-center justify-center text-xs">
            {shapeFill ? '■' : '□'}
          </div>
        </button>
      </div>

      {/* Drawing Tool */}
      <div className="flex gap-2 items-center">
        <button
          onClick={() => {
            if (currentTool === 'draw') {
              // Finish drawing and switch to text
              finishDrawing();
              setCurrentTool('text');
            } else {
              // Save current cursor position before entering draw mode
              if (editorRef.current) {
                editorRef.current.focus();
                const selection = window.getSelection();
                if (selection && selection.rangeCount > 0) {
                  setSavedRange(selection.getRangeAt(0).cloneRange());
                }
              }
              // Switch to draw mode
              setCurrentTool('draw');
            }
          }}
          className={`p-2 rounded transition-colors ${currentTool === 'draw' ? 'bg-yellow-200' : 'hover:bg-purple-100'}`}
          title="Draw"
        >
          <Pencil className="w-4 h-4" />
        </button>
        {currentTool === 'draw' && (
          <>
            <input
              type="color"
              value={drawColor}
              onChange={(e) => setDrawColor(e.target.value)}
              className="w-8 h-8 rounded cursor-pointer"
              title="Draw Color"
            />
            <button
              onClick={clearCanvas}
              className="p-2 hover:bg-red-100 rounded transition-colors"
              title="Clear Drawing"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );

  // Preview version for bento box
  const DiaryPreview = ({ diary }: { diary: DiaryEntry }) => {
    const previewText = diary.content.replace(/<[^>]*>/g, '').substring(0, 200);
    const totalComments = diary.comments.length;

    return (
      <div className="bg-white/95 rounded-xl p-4 backdrop-blur-sm relative" style={{ border: '3px solid #000' }}>
        <div 
          className="text-sm line-clamp-4"
          style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}
          dangerouslySetInnerHTML={{ __html: diary.content.substring(0, 300) + '...' }}
        />
        
        {totalComments > 0 && (
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-blue-500 text-white px-2 py-1 rounded-full text-xs">
            <MessageCircle className="w-3 h-3" />
            {totalComments}
          </div>
        )}

        <div className="mt-3 text-center">
          <p className="text-xs text-purple-600" style={{ fontFamily: 'var(--font-pixel-large)' }}>
            Click to view full diary
          </p>
        </div>
      </div>
    );
  };

  // Partner's diary view with comments
  const PartnerDiaryView = ({ diary }: { diary: DiaryEntry }) => {
    return (
      <div className="bg-white/95 rounded-xl p-6 backdrop-blur-sm relative" style={{ border: '3px solid #000' }}>
        {/* Comment Mode Toolbar */}
        <div className="bg-purple-100 rounded-xl p-3 mb-4 flex gap-2 items-center justify-center" style={{ border: '3px solid #000' }}>
          <button
            onClick={() => setCurrentTool(currentTool === 'comment' ? 'text' : 'comment')}
            className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${currentTool === 'comment' ? 'bg-purple-500 text-white' : 'bg-white hover:bg-purple-200'}`}
            style={{ border: '2px solid #000', fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
          >
            <MessageCircle className="w-4 h-4" />
            {currentTool === 'comment' ? 'Click anywhere to comment' : 'Add Comment'}
          </button>
        </div>

        {/* Diary Content with Comment Markers */}
        <div className="relative" ref={editorContainerRef}>
          {/* Comment Markers */}
          {diary.comments.map((comment) => {
            const commenter = comment.userId === currentUser.id ? currentUser : partner;
            const isExpanded = expandedCommentId === comment.id;
            
            return (
              <div
                key={comment.id}
                className="absolute z-20"
                style={{
                  left: `${comment.position.x}px`,
                  top: `${comment.position.y}px`,
                }}
              >
                {/* Comment Marker - Cat icon */}
                <button
                  onClick={() => setExpandedCommentId(isExpanded ? null : comment.id)}
                  className="relative hover:scale-110 transition-transform"
                  style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }}
                  title={`Comment by ${commenter?.username}`}
                >
                  {commenter && (
                    <div className="bg-white rounded-full p-1" style={{ border: '3px solid #000' }}>
                        <CatDoodle 
                          variant={parseInt(commenter.catIcon)} 
                          color={commenter.color} 
                          size={32} 
                        />
                    </div>
                  )}
                </button>

                {/* Comment Bubble - Shows on click */}
                {isExpanded && (
                  <div
                    className={`absolute top-10 left-0 w-64 ${comment.userId === currentUser.id ? 'bg-yellow-200' : 'bg-pink-200'} rounded-lg shadow-2xl p-3 z-30`}
                    style={{ 
                      border: '3px solid #000',
                      boxShadow: '6px 6px 0 rgba(0,0,0,0.3)'
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-start gap-2 mb-2">
                      {commenter && (
                        <CatDoodle 
                          variant={parseInt(commenter.catIcon)} 
                          color={commenter.color} 
                          size={24} 
                        />
                      )}
                      <div className="flex-1">
                        <p className="text-xs" style={{ fontFamily: 'var(--font-pixel-large)' }}>{commenter?.username}</p>
                        <p className="text-xs text-gray-600" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                          {new Date(comment.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                      <button
                        onClick={() => setExpandedCommentId(null)}
                        className="p-1 hover:bg-black/10 rounded transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    {comment.selectedText && (
                      <div className="bg-white/50 rounded p-2 mb-2 text-xs italic" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                        "{comment.selectedText}"
                      </div>
                    )}
                    <p className="text-sm" style={{ fontFamily: 'var(--font-pixel-large)' }}>{comment.content}</p>
                  </div>
                )}
              </div>
            );
          })}

          {/* Diary Content */}
          <div 
            className="prose max-w-none relative"
            onMouseUp={handleTextSelect}
            onClick={handleCommentClick}
            style={{ 
              fontFamily: 'var(--font-pixel-large)', 
              fontSize: '14px',
              cursor: currentTool === 'comment' ? 'crosshair' : 'default'
            }}
            dangerouslySetInnerHTML={{ __html: diary.content }}
          />
        </div>

        {/* Comment mode indicator */}
        {currentTool === 'comment' && (
          <div className="mt-4 bg-purple-100 rounded-lg p-3 text-center" style={{ border: '2px solid #7C3AED' }}>
            <p className="text-sm text-purple-700" style={{ fontFamily: 'var(--font-pixel-large)' }}>
              💬 Click anywhere in the diary to add a comment
            </p>
          </div>
        )}

        {/* Comment input box */}
        {showCommentBox && commentPosition && (
          <div className="fixed bottom-8 right-8 bg-white rounded-xl p-4 shadow-2xl z-50" style={{ border: '3px solid #7C3AED', width: '400px' }}>
            <div className="flex items-center gap-2 mb-2">
              <MessageCircle className="w-4 h-4 text-purple-600" />
              <p className="text-sm flex-1" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                Adding comment at ({Math.round(commentPosition.x)}, {Math.round(commentPosition.y)})
              </p>
              <button 
                onClick={() => {
                  setShowCommentBox(false);
                  setCommentPosition(null);
                  setCurrentTool('text');
                }}
                className="p-1 hover:bg-gray-100 rounded transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
                placeholder="Write a comment..."
                className="flex-1 px-4 py-2 rounded-lg outline-none"
                style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', border: '2px solid #000' }}
                autoFocus
              />
              <button
                onClick={handleAddComment}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
                style={{ border: '2px solid #000' }}
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const displayName = isPartnerDiary ? (partner?.username || 'Partner') : currentUser.username;
  const displayCat = isPartnerDiary ? partner : currentUser;

  return (
    <>
      <div className="rounded-2xl p-6 shadow-2xl relative overflow-visible h-full flex flex-col" style={{
        background: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
        border: '6px solid #000',
        boxShadow: '12px 12px 0 rgba(0,0,0,0.3)'
      }}>
        
        <div className="flex items-center gap-2 mb-4">
          <PixelIcon type="book" size={28} className="text-black" />
          <h3 className="text-black" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
            {isPartnerDiary ? "PARTNER'S DIARY" : 'MY DIARY'}
          </h3>
        </div>

        {displayCat && (
          <div className="flex items-center gap-2 mb-4">
            <CatDoodle variant={parseInt(displayCat.catIcon)} color={displayCat.color} size={40} />
            <div>
              <p className="text-white" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>{displayName}</p>
              <p className="text-white/80" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>Day {goal.currentDay}</p>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto overflow-x-visible">
          {!diary ? (
            isPartnerDiary ? (
              <div className="bg-white/20 rounded-xl p-6 text-center backdrop-blur-sm h-full flex items-center justify-center" style={{ border: '3px solid rgba(255,255,255,0.3)' }}>
                <p className="text-white" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                  {partner ? `${partner.username} hasn't written yet` : 'No partner'}
                </p>
              </div>
            ) : (
              <div 
                className="bg-white/90 rounded-xl p-6 backdrop-blur-sm cursor-pointer hover:scale-[1.02] transition-transform" 
                style={{ border: '4px solid #000' }}
                onClick={() => setFocusMode(true)}
              >
                <h4 className="mb-4" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>WRITE YOUR THOUGHTS</h4>
                <div
                  className="w-full h-48 px-4 py-3 rounded-lg bg-white flex items-start"
                  style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', border: '3px solid #000' }}
                >
                  <span className="text-gray-400">Click to start writing...</span>
                </div>
              </div>
            )
          ) : (
            <div 
              onClick={() => setFocusMode(true)}
              className="cursor-pointer hover:scale-[1.02] transition-transform"
            >
              <DiaryPreview diary={diary} />
            </div>
          )}
        </div>
      </div>

      {/* Focus Mode Modal */}
      {focusMode && createPortal(
        <div 
          className="fixed inset-0 flex items-center justify-center p-8"
          style={{ 
            zIndex: 999999,
            backdropFilter: 'blur(12px)',
            backgroundColor: 'rgba(0, 0, 0, 0.8)'
          }}
          onClick={() => setFocusMode(false)}
        >
          <div 
            className="max-w-6xl w-full max-h-[95vh] overflow-y-auto rounded-3xl p-8 shadow-2xl relative"
            style={{
              background: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
              border: '8px solid #000',
              boxShadow: '0 0 80px rgba(0,0,0,0.8)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setFocusMode(false)}
              className="absolute top-4 right-4 p-3 bg-black text-white rounded-xl hover:bg-gray-800 transition-all z-10"
              style={{ border: '3px solid #FFF' }}
            >
              <X className="w-6 h-6" />
            </button>

            {/* Auto-save indicator */}
            {isSaving && (
              <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-white/90 px-4 py-2 rounded-full shadow-lg" style={{ border: '2px solid #000' }}>
                <p className="text-sm" style={{ fontFamily: 'var(--font-pixel-large)' }}>Saving...</p>
              </div>
            )}

            {/* Default Header with Date, Goal, and Task */}
            <div className="bg-white/20 rounded-xl p-6 mb-6" style={{ border: '3px solid rgba(255,255,255,0.3)' }}>
              <div className="text-center space-y-2">
                <h1 className="text-white text-2xl" style={{ fontFamily: 'var(--font-pixel)' }}>
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </h1>
                <h2 className="text-white/90 text-xl" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                  Goal: {goal.name}
                </h2>
                {currentTasks && (
                  <h3 className="text-white/80" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px' }}>
                    Day {goal.currentDay} Task: {currentTasks.map(task => task.name).join(', ')}
                  </h3>
                )}
              </div>
            </div>

            {/* User info */}
            {displayCat && (
              <div className="flex items-center gap-3 bg-white/20 rounded-xl p-4 mb-6" style={{ border: '3px solid rgba(255,255,255,0.3)' }}>
                <CatDoodle variant={parseInt(displayCat.catIcon)} color={displayCat.color} size={48} />
                <div>
                  <p className="text-white" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '18px' }}>{displayName}</p>
                  <p className="text-white/80" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
                    {isPartnerDiary ? "Partner's Diary" : "My Diary"}
                  </p>
                </div>
              </div>
            )}

            {/* Editor / Viewer */}
            {!isPartnerDiary ? (
              <div className="bg-white/95 rounded-xl p-6 backdrop-blur-sm relative" style={{ border: '4px solid #000' }}>
                <EditorToolbar />
                
                {/* Rich Text Editor */}
                <div className="relative" ref={editorContainerRef}>
                  {/* Drawing Layers - Behind or in front of text */}
                  {drawingLayers.map((layer, index) => (
                    <div
                      key={index}
                      className="absolute inset-0 pointer-events-none"
                      style={{ zIndex: layer.zIndex }}
                    >
                      <img
                        src={layer.url}
                        alt="Drawing"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ))}
                  
                  <div
                    ref={editorRef}
                    contentEditable={currentTool === 'text'}
                    onInput={handleEditorInput}
                    onClick={(e) => {
                      if (shapeMode && editorRef.current) {
                        e.preventDefault();
                        // Get click position within editor
                        const range = document.caretRangeFromPoint(e.clientX, e.clientY);
                        if (range && editorRef.current.contains(range.startContainer)) {
                          // Create shape and insert at click position
                          const shape = createShape(shapeMode, shapeFill);
                          if (range) {
                            range.insertNode(shape);
                            // Move cursor after the shape
                            range.setStartAfter(shape);
                            range.setEndAfter(shape);
                            const selection = window.getSelection();
                            selection?.removeAllRanges();
                            selection?.addRange(range);
                          }
                          setShapeMode(null);
                          autoSaveDiary(editorRef.current.innerHTML);
                        }
                      }
                    }}
                    className="min-h-[60px] px-6 py-4 rounded-lg outline-none focus:ring-2 focus:ring-purple-500 relative"
                    style={{ 
                      fontFamily: 'var(--font-pixel-large)', 
                      fontSize: '16px',
                      lineHeight: '1.8',
                      border: '2px solid #E5E7EB',
                      pointerEvents: currentTool === 'draw' ? 'none' : 'auto',
                      cursor: shapeMode ? 'crosshair' : 'text',
                      zIndex: 10
                    }}
                    placeholder="Write about your progress today..."
                  />
                  
                  {/* Drawing Canvas Overlay - Positioned on top of editor */}
                  {currentTool === 'draw' && (
                    <div className="absolute inset-0" style={{ pointerEvents: 'none' }}>
                      <canvas
                        ref={canvasRef}
                        className="w-full h-full cursor-crosshair"
                        style={{ 
                          border: '4px dashed #7C3AED',
                          borderRadius: '8px',
                          backgroundColor: 'rgba(124, 58, 237, 0.05)',
                          pointerEvents: 'auto'
                        }}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                      />
                      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-yellow-200 px-4 py-2 rounded-full shadow-lg" style={{ border: '3px solid #000', pointerEvents: 'none' }}>
                        <p className="text-sm" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                          🎨 Drawing Mode - Click pencil again to finish
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {/* Shape mode indicator */}
                  {shapeMode && (
                    <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-pink-200 px-4 py-2 rounded-full shadow-lg z-10" style={{ border: '3px solid #000', pointerEvents: 'none' }}>
                      <p className="text-sm" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                        🔷 Click anywhere to place {shapeMode}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : diary ? (
              <PartnerDiaryView diary={diary} />
            ) : null}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}