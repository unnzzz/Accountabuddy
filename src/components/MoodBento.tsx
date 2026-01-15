import { useState, useRef, useEffect } from 'react';
import { User, Goal, MoodEntry, HistoryData } from '../types';
import { Camera, Upload, Image as ImageIcon, X, Smile } from 'lucide-react';
import CatDoodle from './CatDoodle';
import PixelIcon from './PixelIcon';
import { ImageWithFallback } from './figma/ImageWithFallback';
import * as storage from '../utils/storage';

interface MoodBentoProps {
  currentUser: User;
  partner?: User;
  goal: Goal;
  historyData: HistoryData;
  setHistoryData: (data: HistoryData) => void;
  setGoal: (goal: Goal) => void;
}

export default function MoodBento({ currentUser, partner, goal, historyData, setHistoryData, setGoal }: MoodBentoProps) {
  const [showUploadOptions, setShowUploadOptions] = useState(false);
  const [isCameraMode, setIsCameraMode] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<string>('unknown');
  const [isVideoReady, setIsVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Get current day's mood entries for both users from goal object
  const userMoods = (goal.moodEntries || []).filter(
    m => m.userId === currentUser.id && m.day === goal.currentDay
  );
  const partnerMoods = (goal.moodEntries || []).filter(
    m => partner && m.userId === partner.id && m.day === goal.currentDay
  );

  // Log mood entries for debugging real-time sync
  useEffect(() => {
    console.log('🎨 MoodBento: Goal updated, moods reloaded');
    console.log('   User moods:', userMoods.length);
    console.log('   Partner moods:', partnerMoods.length);
    console.log('   Total mood entries in goal:', (goal.moodEntries || []).length);
    console.log('   Goal updatedAt:', goal.updatedAt);
  }, [goal.moodEntries, goal.id, goal.updatedAt, userMoods.length, partnerMoods.length]);

  // Initialize camera when modal opens
  useEffect(() => {
    const initCamera = async () => {
      if (isCameraMode && videoRef.current && !streamRef.current) {
        try {
          console.log('🎬 Initializing camera for video element...');
          
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
              facingMode: 'user',
              width: { ideal: 1280 },
              height: { ideal: 720 }
            } 
          });
          
          console.log('✅ Camera stream obtained');
          
          const video = videoRef.current;
          if (!video) {
            console.error('❌ Video element disappeared');
            return;
          }
          
          video.srcObject = stream;
          streamRef.current = stream;
          
          console.log('✅ Stream attached to video element');
          
          // Wait for the video to load and play
          video.onloadedmetadata = async () => {
            console.log('✅ Video metadata loaded');
            
            try {
              await video.play();
              console.log('✅ Video playing');
              
              // Poll for valid dimensions
              let attempts = 0;
              const checkInterval = setInterval(() => {
                attempts++;
                console.log(`   Checking dimensions (attempt ${attempts}): ${video.videoWidth}x${video.videoHeight}`);
                
                if (video.videoWidth > 0 && video.videoHeight > 0) {
                  clearInterval(checkInterval);
                  setIsVideoReady(true);
                  console.log('✅ Video ready to capture!');
                } else if (attempts > 30) {
                  clearInterval(checkInterval);
                  console.error('❌ Video dimensions timeout');
                }
              }, 200);
            } catch (playErr) {
              console.error('❌ Video play error:', playErr);
            }
          };
        } catch (err) {
          console.error('❌ Camera initialization error:', err);
          setIsCameraMode(false);
          
          const errorMsg = err instanceof Error ? err.message : 'Unknown error';
          alert(`Camera Error: ${errorMsg}\n\nPlease try \"Upload Photo/GIF\" instead.`);
        }
      }
    };
    
    if (isCameraMode) {
      initCamera();
    } else {
      setIsVideoReady(false);
    }
  }, [isCameraMode]);

  const canAddMore = userMoods.length < 5;

  // Start camera - now just opens the modal
  const startCamera = async () => {
    setIsCameraMode(true);
    setShowUploadOptions(false);
    console.log('✅ Camera modal opened with ready video');
  };

  // Capture photo from camera
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      console.log('📸 Capturing photo...');
      console.log('   Video dimensions:', video.videoWidth, 'x', video.videoHeight);
      console.log('   Video ready state:', video.readyState);
      
      // Validate video has valid dimensions
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        console.error('❌ Video has invalid dimensions!');
        alert('Camera not ready. Please wait a moment and try again.');
        return;
      }
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      console.log('   Canvas set to:', canvas.width, 'x', canvas.height);
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Draw the current video frame onto the canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert canvas to data URL with quality setting
        const imageUrl = canvas.toDataURL('image/jpeg', 0.8); // Use JPEG with 80% quality to reduce size
        
        console.log('   Image captured, size:', Math.round(imageUrl.length / 1024), 'KB');
        
        if (imageUrl && imageUrl.length > 100) {
          addMoodEntry(imageUrl, 'camera');
          stopCamera();
        } else {
          console.error('❌ Failed to capture image - data URL too small');
          alert('Failed to capture photo. Please try again.');
        }
      } else {
        console.error('❌ Failed to get canvas context');
        alert('Failed to capture photo. Please try again.');
      }
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraMode(false);
  };

  // Handle file upload (image or GIF)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const imageUrl = event.target?.result as string;
      const type = file.type === 'image/gif' ? 'gif' : 'photo';
      addMoodEntry(imageUrl, type);
      setShowUploadOptions(false);
    };
    reader.readAsDataURL(file);
  };

  // Add mood entry to history
  const addMoodEntry = async (imageUrl: string, type: 'photo' | 'gif' | 'camera') => {
    if (!canAddMore) return;

    const newMood: MoodEntry = {
      id: Date.now().toString(),
      imageUrl,
      type,
      userId: currentUser.id,
      day: goal.currentDay,
      createdAt: new Date().toISOString(),
    };

    // Update local historyData for backward compatibility
    setHistoryData({
      ...historyData,
      moods: [...(historyData.moods || []), newMood],
    });

    // Update goal object and sync to Supabase
    const updatedGoal = {
      ...goal,
      moodEntries: [...(goal.moodEntries || []), newMood],
    };

    try {
      await storage.updateGoal(updatedGoal);
      setGoal(updatedGoal);
      console.log('✅ Mood saved to cloud');
    } catch (error) {
      console.error('❌ Failed to save mood:', error);
    }
  };

  // Delete mood entry
  const deleteMood = async (moodId: string) => {
    // Update local historyData for backward compatibility
    setHistoryData({
      ...historyData,
      moods: (historyData.moods || []).filter(m => m.id !== moodId),
    });

    // Update goal object and sync to Supabase
    const updatedGoal = {
      ...goal,
      moodEntries: (goal.moodEntries || []).filter(m => m.id !== moodId),
    };

    try {
      await storage.updateGoal(updatedGoal);
      setGoal(updatedGoal);
      console.log('✅ Mood deleted from cloud');
    } catch (error) {
      console.error('❌ Failed to delete mood:', error);
    }
  };

  return (
    <div className="rounded-2xl p-6 shadow-2xl relative h-full flex flex-col" style={{
      background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
      border: '6px solid #000',
      boxShadow: '12px 12px 0 rgba(0,0,0,0.3)'
    }}>
      
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <PixelIcon type="image" size={28} className="text-black" />
          <h3 className="text-black" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
            MOOD RN
          </h3>
        </div>
        <div className="bg-black text-yellow-300 px-2 py-1 rounded" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '10px' }}>
          {userMoods.length}/5
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4">
        {/* Current User's Moods */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <CatDoodle variant={parseInt(currentUser.catIcon)} color={currentUser.color} size={24} />
            <p className="text-white" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
              {currentUser.username}
            </p>
          </div>
          
          {/* Mood Grid */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {userMoods.map((mood) => (
              <div key={mood.id} className="relative group">
                <div className="aspect-square bg-white rounded-lg overflow-hidden" style={{ border: '3px solid #000' }}>
                  <img 
                    src={mood.imageUrl} 
                    alt="Mood" 
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  onClick={() => deleteMood(mood.id)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ border: '2px solid #000' }}
                >
                  <X className="w-3 h-3" />
                </button>
                {mood.type === 'gif' && (
                  <div className="absolute bottom-1 right-1 bg-purple-500 text-white px-1 rounded text-xs" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '8px' }}>
                    GIF
                  </div>
                )}
                {mood.type === 'camera' && (
                  <div className="absolute bottom-1 right-1 bg-blue-500 text-white px-1 rounded text-xs" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '8px' }}>
                    📷
                  </div>
                )}
              </div>
            ))}
            
            {/* Add button */}
            {canAddMore && (
              <button
                onClick={() => setShowUploadOptions(!showUploadOptions)}
                className="aspect-square bg-white/30 rounded-lg border-4 border-dashed border-white hover:bg-white/50 transition-colors flex items-center justify-center"
              >
                <Smile className="w-8 h-8 text-white" />
              </button>
            )}
          </div>

          {/* Upload Options */}
          {showUploadOptions && canAddMore && (
            <div className="bg-white rounded-xl p-3 space-y-2" style={{ border: '3px solid #000' }}>
              {permissionStatus === 'denied' && (
                <div className="bg-red-100 border-2 border-red-500 rounded-lg p-3 mb-2">
                  <p className="text-red-800 text-xs mb-2" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                    🔒 CAMERA BLOCKED
                  </p>
                  <p className="text-red-700 text-xs mb-2">
                    Your browser is blocking camera access.
                  </p>
                  <div className="text-xs text-red-600 space-y-1">
                    <p>1. Click the 🔒 or 🎥 in the address bar</p>
                    <p>2. Change Camera to "Allow"</p>
                    <p>3. Refresh page (Ctrl+R or Cmd+R)</p>
                  </div>
                </div>
              )}
              
              <button
                onClick={startCamera}
                className="w-full flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                style={{ border: '2px solid #000', fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}
              >
                <Camera className="w-4 h-4" />
                Take Photo
                {permissionStatus !== 'unknown' && (
                  <span className="ml-auto text-xs">
                    ({permissionStatus})
                  </span>
                )}
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center gap-2 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
                style={{ border: '2px solid #000', fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}
              >
                <Upload className="w-4 h-4" />
                Upload Photo/GIF
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,image/gif"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          )}
        </div>

        {/* Partner's Moods */}
        {partner && partnerMoods.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <CatDoodle variant={parseInt(partner.catIcon)} color={partner.color} size={24} />
              <p className="text-white" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
                {partner.username}
              </p>
            </div>
            
            {/* Partner Mood Grid */}
            <div className="grid grid-cols-3 gap-2">
              {partnerMoods.map((mood) => (
                <div key={mood.id} className="relative">
                  <div className="aspect-square bg-white rounded-lg overflow-hidden" style={{ border: '3px solid #000' }}>
                    <img 
                      src={mood.imageUrl} 
                      alt="Partner Mood" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {mood.type === 'gif' && (
                    <div className="absolute bottom-1 right-1 bg-purple-500 text-white px-1 rounded text-xs" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '8px' }}>
                      GIF
                    </div>
                  )}
                  {mood.type === 'camera' && (
                    <div className="absolute bottom-1 right-1 bg-blue-500 text-white px-1 rounded text-xs" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '8px' }}>
                      📷
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {partner && partnerMoods.length === 0 && userMoods.length > 0 && (
          <div className="bg-white/20 rounded-lg p-3 text-center" style={{ border: '2px solid rgba(255,255,255,0.3)' }}>
            <p className="text-white/80 text-xs" style={{ fontFamily: 'var(--font-pixel-large)' }}>
              Waiting for {partner.username}'s mood...
            </p>
          </div>
        )}
      </div>

      {/* Camera Modal */}
      {isCameraMode && (
        <div className="fixed inset-0 bg-black/90 z-[999999] flex items-center justify-center p-8">
          <div className="bg-white rounded-2xl p-6 max-w-2xl w-full" style={{ border: '6px solid #000' }}>
            <div className="flex justify-between items-center mb-4">
              <h3 style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}>TAKE A PHOTO</h3>
              <button
                onClick={stopCamera}
                className="p-2 hover:bg-gray-100 rounded transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="relative bg-black rounded-xl overflow-hidden mb-4" style={{ border: '4px solid #000' }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full"
              />
            </div>

            <div className="flex gap-3 justify-center">
              <button
                onClick={capturePhoto}
                className="px-6 py-3 bg-yellow-500 text-black rounded-xl hover:bg-yellow-600 transition-colors flex items-center gap-2"
                style={{ border: '3px solid #000', fontFamily: 'var(--font-pixel-large)' }}
              >
                <Camera className="w-5 h-5" />
                Capture
              </button>
              <button
                onClick={stopCamera}
                className="px-6 py-3 bg-gray-300 text-black rounded-xl hover:bg-gray-400 transition-colors"
                style={{ border: '3px solid #000', fontFamily: 'var(--font-pixel-large)' }}
              >
                Cancel
              </button>
            </div>

            {/* Hidden canvas for capturing */}
            <canvas ref={canvasRef} className="hidden" />
          </div>
        </div>
      )}
    </div>
  );
}