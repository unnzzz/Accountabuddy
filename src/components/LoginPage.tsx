import { useState } from 'react';
import { ArrowLeft, LogIn, AlertCircle } from 'lucide-react';
import CatDoodle from './CatDoodle';

interface LoginPageProps {
  onLogin: (email: string, password: string) => void;
  existingUsers: any[];
  onBack: () => void;
}

export default function LoginPage({ onLogin, existingUsers, onBack }: LoginPageProps) {
  const [loginInput, setLoginInput] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = () => {
    if (!loginInput.trim()) {
      setError('Please enter your username or email');
      return;
    }

    if (!password.trim()) {
      setError('Please enter your password');
      return;
    }

    console.log('🔑 LoginPage: Attempting login');
    console.log('   Input:', loginInput);
    console.log('   Available users:', existingUsers.length);
    
    // Try to determine if input is email or username
    const isEmail = loginInput.includes('@');
    
    if (isEmail) {
      // Input is an email, use it directly
      console.log('   Detected as EMAIL, logging in directly');
      onLogin(loginInput.trim(), password);
    } else {
      // Input is a username, find the email from existingUsers
      console.log('   Detected as USERNAME, looking up email...');
      console.log('   Searching in users:', existingUsers.map(u => u?.username || 'invalid').join(', '));
      
      const user = existingUsers.find(u => 
        u && u.username && u.username.toLowerCase() === loginInput.trim().toLowerCase()
      );
      
      if (!user) {
        console.log('   ❌ Username not found in loaded users');
        setError('Username not found. Try using your email instead or sign up.');
        return;
      }
      
      console.log('   ✅ Found user:', user.username, '→', user.email);
      onLogin(user.email, password);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)' }}>
      {/* Pixel background pattern */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" 
           style={{
             backgroundImage: 'repeating-linear-gradient(0deg, #000 0px, #000 2px, transparent 2px, transparent 4px), repeating-linear-gradient(90deg, #000 0px, #000 2px, transparent 2px, transparent 4px)',
             backgroundSize: '20px 20px',
             imageRendering: 'pixelated'
           }}
      />

      <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl relative z-10" 
           style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
        
        {/* Back Button */}
        <button
          onClick={onBack}
          className="mb-6 flex items-center gap-2 text-gray-600 hover:text-black transition-colors"
          style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* Header */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center" 
               style={{ border: '4px solid #000' }}>
            <LogIn className="w-10 h-10 text-white" />
          </div>
        </div>

        <h1 className="text-center mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '28px' }}>
          WELCOME BACK
        </h1>
        <p className="text-center text-gray-600 mb-8" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
          Enter your username or email to continue
        </p>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-100 rounded-xl p-4 flex items-start gap-3" style={{ border: '3px solid #FCA5A5' }}>
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <p className="text-red-800" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
              {error}
            </p>
          </div>
        )}

        {/* Username Input */}
        <div className="mb-6">
          <label className="block mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
            USERNAME OR EMAIL
          </label>
          <input
            type="text"
            value={loginInput}
            onChange={(e) => {
              setLoginInput(e.target.value);
              setError('');
            }}
            onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            placeholder="Enter your username or email..."
            className="w-full px-4 py-3 rounded-xl outline-none"
            style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px', border: '3px solid #000' }}
            autoFocus
          />
        </div>

        {/* Password Input */}
        <div className="mb-6">
          <label className="block mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
            PASSWORD
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError('');
            }}
            onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            placeholder="Enter your password..."
            className="w-full px-4 py-3 rounded-xl outline-none"
            style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px', border: '3px solid #000' }}
          />
        </div>

        {/* Login Button */}
        <button
          onClick={handleLogin}
          disabled={!loginInput.trim() || !password.trim()}
          className="w-full py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
          style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px', border: '4px solid #000' }}
        >
          LOGIN
        </button>

        {/* Existing Users List */}
        {existingUsers.length > 0 && (
          <div className="mt-8">
            <p className="mb-4 text-gray-600" style={{ fontFamily: 'var(--font-pixel)', fontSize: '12px' }}>
              EXISTING USERS:
            </p>
            <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto">
              {existingUsers.map((user) => (
                <button
                  key={user.id}
                  onClick={() => {
                    setLoginInput(user.username);
                    setError('');
                  }}
                  className="p-3 rounded-xl hover:bg-gray-100 transition-colors flex flex-col items-center gap-2"
                  style={{ border: '2px solid #000' }}
                >
                  <CatDoodle variant={parseInt(user.catIcon)} color={user.color} size={40} />
                  <p className="text-xs truncate w-full" style={{ fontFamily: 'var(--font-pixel-large)' }}>
                    {user.username}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}