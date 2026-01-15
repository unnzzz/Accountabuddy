import CatDoodle from './CatDoodle';
import PixelIcon from './PixelIcon';

interface LandingPageProps {
  onSignup: () => void;
  onLogin: () => void;
}

export default function LandingPage({ onSignup, onLogin }: LandingPageProps) {
  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Hero Section with Sky Blue Background */}
      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-sky-400"
               style={{ imageRendering: 'pixelated' }}>
        
        {/* White Pixel Clouds */}
        {/* Small Cloud 1 */}
        <div className="absolute top-24 left-12" style={{ 
          imageRendering: 'pixelated',
          animation: 'cloudFloat1 4s ease-in-out infinite'
        }}>
          <div className="flex">
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
          </div>
        </div>

        {/* Tiny Cloud */}
        <div className="absolute top-32 right-24" style={{ 
          imageRendering: 'pixelated',
          animation: 'cloudFloat2 3s ease-in-out infinite',
          animationDelay: '0.5s'
        }}>
          <div className="flex">
            <div style={{ width: '16px', height: '16px', backgroundColor: '#fff' }} />
            <div style={{ width: '16px', height: '16px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '16px', height: '16px', backgroundColor: '#fff' }} />
            <div style={{ width: '16px', height: '16px', backgroundColor: '#fff' }} />
            <div style={{ width: '16px', height: '16px', backgroundColor: '#fff' }} />
          </div>
        </div>

        {/* Medium Cloud */}
        <div className="absolute top-56 left-1/3" style={{ 
          imageRendering: 'pixelated',
          animation: 'cloudFloat3 5s ease-in-out infinite',
          animationDelay: '1s'
        }}>
          <div className="flex">
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
            <div style={{ width: '28px', height: '28px', backgroundColor: '#fff' }} />
          </div>
        </div>

        {/* Small Cloud 2 */}
        <div className="absolute bottom-1/3 right-12" style={{ 
          imageRendering: 'pixelated',
          animation: 'cloudFloat1 4.5s ease-in-out infinite',
          animationDelay: '1.5s'
        }}>
          <div className="flex">
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
            <div style={{ width: '24px', height: '24px', backgroundColor: '#fff' }} />
          </div>
        </div>

        {/* Big Cloud - Wide and Fluffy */}
        <div className="absolute top-1/3 right-1/4" style={{ 
          imageRendering: 'pixelated',
          animation: 'cloudFloat2 6s ease-in-out infinite',
          animationDelay: '0.8s'
        }}>
          <div className="flex">
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
            <div style={{ width: '32px', height: '32px', backgroundColor: '#fff' }} />
          </div>
        </div>

        {/* Small Cloud 3 - Bottom Left */}
        <div className="absolute bottom-24 left-16" style={{ 
          imageRendering: 'pixelated',
          animation: 'cloudFloat3 5.5s ease-in-out infinite',
          animationDelay: '2s'
        }}>
          <div className="flex">
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
          </div>
          <div className="flex">
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
            <div style={{ width: '20px', height: '20px', backgroundColor: '#fff' }} />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-center mb-8 text-black relative z-10 drop-shadow-lg px-4" 
            style={{ 
              fontFamily: 'var(--font-pixel)', 
              fontSize: 'clamp(40px, 8vw, 80px)', 
              letterSpacing: '4px',
              textShadow: '-2px -2px 0 #fff, 2px -2px 0 #fff, -2px 2px 0 #fff, 2px 2px 0 #fff, -3px 0 0 #fff, 3px 0 0 #fff, 0 -3px 0 #fff, 0 3px 0 #fff'
            }}>
          ACCOUNTA-BUDDY
        </h1>

        {/* Main Cat Character */}
        <div className="relative z-10 mb-8 animate-bounce" style={{ animationDuration: '2s' }}>
          <CatDoodle variant={3} color="#FF1493" size={120} />
        </div>

        {/* Buttons */}
        <div className="relative z-10 flex flex-col gap-4">
          {/* Press Start Button */}
          <button
            onClick={onSignup}
            className="px-10 py-4 bg-black text-white hover:bg-gray-900 transition-all transform hover:scale-105"
            style={{ 
              fontFamily: 'var(--font-pixel)', 
              fontSize: '20px',
              border: '4px solid #fff',
              boxShadow: '0 8px 0 rgba(0,0,0,0.3)',
              imageRendering: 'pixelated'
            }}
          >
            ▶ PRESS START
          </button>

          {/* Login Button */}
          <button
            onClick={onLogin}
            className="px-10 py-4 bg-purple-600 text-white hover:bg-purple-700 transition-all transform hover:scale-105"
            style={{ 
              fontFamily: 'var(--font-pixel)', 
              fontSize: '16px',
              border: '4px solid #fff',
              boxShadow: '0 8px 0 rgba(0,0,0,0.3)',
              imageRendering: 'pixelated'
            }}
          >
            LOGIN
          </button>
        </div>

        {/* Pixel Ground Border */}
      </section>

      {/* Black Section - What is ACCOUNTA-BUDDY? */}
      <section className="relative bg-black text-white py-24 px-8"
               style={{ imageRendering: 'pixelated' }}>
        
        {/* Pixels blending from previous section */}
        <div className="absolute top-0 left-24" style={{ width: '32px', height: '32px', backgroundColor: '#87CEEB', imageRendering: 'pixelated' }} />
        <div className="absolute top-0 right-24" style={{ width: '32px', height: '32px', backgroundColor: '#87CEEB', imageRendering: 'pixelated' }} />
        
        {/* Pixel decorations */}
        <div className="absolute top-16 left-12 animate-pulse" style={{ width: '24px', height: '24px', backgroundColor: '#fff', imageRendering: 'pixelated' }} />
        <div className="absolute top-24 right-20 animate-pulse" style={{ width: '32px', height: '32px', backgroundColor: '#FF1493', imageRendering: 'pixelated', animationDelay: '0.5s' }} />
        <div className="absolute top-40 left-32" style={{ width: '16px', height: '16px', backgroundColor: '#9370DB', imageRendering: 'pixelated' }} />
        
        {/* Pixels blending into next section */}
        <div className="absolute bottom-0 left-16" style={{ width: '48px', height: '48px', backgroundColor: '#FFD700', imageRendering: 'pixelated' }} />

        <div className="max-w-6xl mx-auto">
          <h2 className="text-center mb-16" 
              style={{ fontFamily: 'var(--font-pixel)', fontSize: 'clamp(32px, 6vw, 56px)', letterSpacing: '3px' }}>
            MEET YOUR BUDDIES
          </h2>

          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* Left side - Cat buddies */}
            <div className="flex flex-col items-center gap-8">
              <div className="flex gap-6 justify-center flex-wrap">
                <CatDoodle variant={0} color="#A8DADC" size={80} />
                <CatDoodle variant={2} color="#FFB6C1" size={80} />
                <CatDoodle variant={5} color="#B185DB" size={80} />
              </div>
              <div className="flex gap-6 justify-center flex-wrap">
                <CatDoodle variant={3} color="#2A9D8F" size={80} />
                <CatDoodle variant={1} color="#F4A261" size={80} />
              </div>
            </div>

            {/* Right side - Description */}
            <div className="space-y-6">
              <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px', lineHeight: '1.8' }}>
                A retro-style goal tracking app where you team up with accountability partners 
                to achieve your dreams together.
              </p>
              <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px', lineHeight: '1.8' }}>
                Set goals and let AI break them into manageable tasks. Invite up to 5 friends 
                to join your goal. Track daily progress with checklists, brainstorm on shared 
                whiteboards with sticky notes, and write diary entries where your team can 
                leave supportive comments.
              </p>
              <p className="text-gray-400" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px', lineHeight: '1.8' }}>
                Perfect for students studying together, friends working on fitness goals, 
                or teams building projects! 🎮✨
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Yellow Section - Features */}
      <section className="relative bg-yellow-400 py-24 px-8"
               style={{ imageRendering: 'pixelated' }}>
        
        {/* Pixels blending from previous section */}
        <div className="absolute top-0 left-12" style={{ width: '32px', height: '32px', backgroundColor: '#000', imageRendering: 'pixelated' }} />
        <div className="absolute top-0 right-12" style={{ width: '32px', height: '32px', backgroundColor: '#000', imageRendering: 'pixelated' }} />
        
        {/* Pixel border decoration at top */}
        <div className="absolute top-0 left-0 right-0 h-8 flex">
          {Array.from({ length: 40 }).map((_, i) => (
            <div key={i} className={`flex-1 ${i % 4 === 0 ? 'bg-yellow-300' : i % 4 === 1 ? 'bg-yellow-500' : i % 4 === 2 ? 'bg-black' : 'bg-yellow-400'}`} 
                 style={{ imageRendering: 'pixelated' }} />
          ))}
        </div>

        {/* Pixel decorations */}
        <div className="absolute top-16 left-8" style={{ width: '32px', height: '32px', backgroundColor: '#000', imageRendering: 'pixelated' }} />
        <div className="absolute top-32 right-12" style={{ width: '32px', height: '32px', backgroundColor: '#4169E1', imageRendering: 'pixelated' }} />
        <div className="absolute bottom-32 left-16" style={{ width: '32px', height: '32px', backgroundColor: '#FF1493', imageRendering: 'pixelated' }} />
        <div className="absolute bottom-48 right-20" style={{ width: '32px', height: '32px', backgroundColor: '#000', imageRendering: 'pixelated' }} />
        
        {/* Pixels blending into next section */}
        <div className="absolute bottom-0 left-24" style={{ width: '64px', height: '64px', backgroundColor: '#9370DB', imageRendering: 'pixelated' }} />
        <div className="absolute bottom-0 right-32" style={{ width: '64px', height: '64px', backgroundColor: '#9370DB', imageRendering: 'pixelated' }} />

        <div className="max-w-6xl mx-auto relative z-10">
          <h2 className="text-center mb-16 text-black" 
              style={{ fontFamily: 'var(--font-pixel)', fontSize: 'clamp(32px, 6vw, 56px)', letterSpacing: '3px' }}>
            POWER-UPS
          </h2>

          {/* Additional Features Grid */}
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto mb-12">
            <div className="bg-purple-600 text-white p-6 border-8 border-black flex flex-col items-center justify-center text-center relative overflow-hidden"
                 style={{ imageRendering: 'pixelated' }}>
              {/* Pixel corner decorations */}
              <div className="absolute top-0 left-0" style={{ width: '16px', height: '16px', backgroundColor: '#9370DB' }} />
              <div className="absolute top-0 right-0" style={{ width: '16px', height: '16px', backgroundColor: '#9370DB' }} />
              <div className="absolute bottom-0 left-0" style={{ width: '16px', height: '16px', backgroundColor: '#9370DB' }} />
              <div className="absolute bottom-0 right-0" style={{ width: '16px', height: '16px', backgroundColor: '#9370DB' }} />
              
              <div className="relative z-10 flex flex-col items-center">
                <PixelIcon name="checkcircle" className="w-16 h-16 mb-4 text-yellow-300 mx-auto" />
                <h4 className="mb-3" style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}>
                  DAILY CHECKLISTS
                </h4>
                <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px', lineHeight: '1.6' }}>
                  Day-specific tasks with progress tracking
                </p>
              </div>
            </div>

            <div className="bg-pink-500 text-white p-6 border-8 border-black flex flex-col items-center text-center relative overflow-hidden"
                 style={{ imageRendering: 'pixelated' }}>
              {/* Pixel corner decorations */}
              <div className="absolute top-0 left-0" style={{ width: '16px', height: '16px', backgroundColor: '#FF1493' }} />
              <div className="absolute top-0 right-0" style={{ width: '16px', height: '16px', backgroundColor: '#FF1493' }} />
              <div className="absolute bottom-0 left-0" style={{ width: '16px', height: '16px', backgroundColor: '#FF1493' }} />
              <div className="absolute bottom-0 right-0" style={{ width: '16px', height: '16px', backgroundColor: '#FF1493' }} />
              
              <div className="relative z-10 flex flex-col items-center">
                <PixelIcon name="edit2" className="w-16 h-16 mb-4 text-white mx-auto" />
                <h4 className="mb-3" style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}>
                  WHITEBOARDS
                </h4>
                <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px', lineHeight: '1.6' }}>
                  Draw & share with sticky notes
                </p>
              </div>
            </div>

            <div className="bg-yellow-500 text-black p-6 border-8 border-black flex flex-col items-center text-center relative overflow-hidden"
                 style={{ imageRendering: 'pixelated' }}>
              {/* Pixel corner decorations */}
              <div className="absolute top-0 left-0" style={{ width: '16px', height: '16px', backgroundColor: '#FFD700' }} />
              <div className="absolute top-0 right-0" style={{ width: '16px', height: '16px', backgroundColor: '#FFD700' }} />
              <div className="absolute bottom-0 left-0" style={{ width: '16px', height: '16px', backgroundColor: '#FFD700' }} />
              <div className="absolute bottom-0 right-0" style={{ width: '16px', height: '16px', backgroundColor: '#FFD700' }} />
              
              <div className="relative z-10 flex flex-col items-center">
                <PixelIcon name="bookopen" className="w-16 h-16 mb-4 text-purple-600 mx-auto" />
                <h4 className="mb-3" style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px' }}>
                  DIARIES
                </h4>
                <p style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px', lineHeight: '1.6' }}>
                  Comment on each other's entries
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Purple Section - CTA */}
      <section className="relative bg-gradient-to-br from-purple-600 via-pink-500 to-purple-700 py-24 px-8"
               style={{ imageRendering: 'pixelated' }}>
        
        {/* Pixels blending from previous section */}
        <div className="absolute top-0 left-20" style={{ width: '48px', height: '48px', backgroundColor: '#FFD700', imageRendering: 'pixelated' }} />
        <div className="absolute top-0 right-28" style={{ width: '48px', height: '48px', backgroundColor: '#FFD700', imageRendering: 'pixelated' }} />
        
        {/* Pixel decorations */}
        <div className="absolute top-16 left-8" style={{ width: '32px', height: '32px', backgroundColor: '#FFD700', imageRendering: 'pixelated' }} />
        <div className="absolute top-32 left-20" style={{ width: '32px', height: '32px', backgroundColor: '#fff', imageRendering: 'pixelated' }} />
        <div className="absolute top-24 right-12" style={{ width: '32px', height: '32px', backgroundColor: '#fff', imageRendering: 'pixelated' }} />
        <div className="absolute top-40 right-24" style={{ width: '32px', height: '32px', backgroundColor: '#FFD700', imageRendering: 'pixelated' }} />
        <div className="absolute bottom-20 left-16" style={{ width: '32px', height: '32px', backgroundColor: '#FFD700', imageRendering: 'pixelated' }} />
        <div className="absolute bottom-32 right-20" style={{ width: '32px', height: '32px', backgroundColor: '#fff', imageRendering: 'pixelated' }} />
        
        {/* Floating cats */}
        <div className="absolute top-12 left-12 animate-bounce" style={{ animationDuration: '3s' }}>
          <CatDoodle variant={0} color="#FFF" size={50} />
        </div>
        <div className="absolute top-20 right-16 animate-bounce" style={{ animationDuration: '2.5s', animationDelay: '0.5s' }}>
          <CatDoodle variant={2} color="#FFF" size={50} />
        </div>
        <div className="absolute bottom-16 left-20 animate-bounce" style={{ animationDuration: '2.8s', animationDelay: '1s' }}>
          <CatDoodle variant={5} color="#FFF" size={50} />
        </div>

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <h2 className="mb-8 text-white" 
              style={{ fontFamily: 'var(--font-pixel)', fontSize: 'clamp(32px, 6vw, 56px)', letterSpacing: '2px' }}>
            START YOUR JOURNEY!
          </h2>
          
          <p className="text-white mb-12 opacity-90" 
             style={{ fontFamily: 'var(--font-pixel-large)', fontSize: 'clamp(14px, 2vw, 18px)' }}>
            Join ACCOUNTA-BUDDY and achieve your dreams with friends! 🎮✨
          </p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center">
            <button
              onClick={onSignup}
              className="px-12 py-6 bg-yellow-400 text-black hover:bg-yellow-300 transition-all transform hover:scale-105"
              style={{ 
                fontFamily: 'var(--font-pixel)', 
                fontSize: '24px', 
                border: '6px solid #000', 
                boxShadow: '8px 8px 0 rgba(0,0,0,0.4)',
                imageRendering: 'pixelated'
              }}
            >
              SIGN UP
            </button>
            
            <button
              onClick={onLogin}
              className="px-12 py-6 bg-white text-black hover:bg-gray-100 transition-all transform hover:scale-105"
              style={{ 
                fontFamily: 'var(--font-pixel)', 
                fontSize: '24px', 
                border: '6px solid #000', 
                boxShadow: '8px 8px 0 rgba(0,0,0,0.4)',
                imageRendering: 'pixelated'
              }}
            >
              LOGIN
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}