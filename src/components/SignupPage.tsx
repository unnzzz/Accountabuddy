import { useState } from 'react';
import { User } from '../types';
import CatDoodle from './CatDoodle';
import { Trash2, X, ArrowLeft, Sparkles } from 'lucide-react';

interface SignupPageProps {
  onSignup: (user: User) => void;
  existingUsers: User[];
  onClearAll: () => void;
  onBack: () => void;
}

const CAT_ICONS = [
  { id: 0, color: '#A8DADC' },
  { id: 1, color: '#F4A261' },
  { id: 2, color: '#E9C46A' },
  { id: 3, color: '#2A9D8F' },
  { id: 4, color: '#E76F51' },
  { id: 5, color: '#B185DB' },
  { id: 6, color: '#88D498' },
  { id: 7, color: '#F28482' },
];

export default function SignupPage({ onSignup, existingUsers, onClearAll, onBack }: SignupPageProps) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedCat, setSelectedCat] = useState('0');
  const [selectedColor, setSelectedColor] = useState('#A8DADC');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [error, setError] = useState('');

  const colors = [
    '#A8DADC',
    '#F4A261',
    '#E9C46A',
    '#2A9D8F',
    '#E76F51',
    '#B185DB',
    '#88D498',
    '#F28482',
    '#FF5733',
    '#33FF57',
    '#3357FF',
    '#FF33A1',
    '#FF3333',
    '#33FF33',
    '#3333FF',
    '#FF33FF',
  ];

  const handleSignup = () => {
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    if (!email.trim()) {
      setError('Please enter an email');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid email address');
      return;
    }

    // Check if username already exists
    const existingUser = existingUsers.find(u => u && u.username && u.username.toLowerCase() === username.trim().toLowerCase());
    if (existingUser) {
      setError('Username already taken. Please choose another.');
      return;
    }

    // Check if email already exists
    const existingEmail = existingUsers.find(u => u && u.email && u.email.toLowerCase() === email.trim().toLowerCase());
    if (existingEmail) {
      setError('Email already registered. Please use another or login.');
      return;
    }

    if (!password.trim()) {
      setError('Please enter a password');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    const newUser: User = {
      id: Date.now().toString(),
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password: password,
      catIcon: selectedCat,
      color: selectedColor,
      notifications: [],
    };

    onSignup(newUser);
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

      <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl relative z-10" style={{ border: '6px solid #000', boxShadow: '12px 12px 0 rgba(0,0,0,0.3)' }}>
        
        {/* Back Button */}
        <button
          onClick={onBack}
          className="mb-6 flex items-center gap-2 text-gray-600 hover:text-black transition-colors"
          style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <h1 className="text-center mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '28px' }}>CREATE ACCOUNT</h1>
        <p className="text-center text-gray-600 mb-8" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '14px' }}>
          Pick your cat avatar and join the adventure! 🎮
        </p>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-100 rounded-xl p-3 text-center" style={{ border: '3px solid #FCA5A5' }}>
            <p className="text-red-800" style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '12px' }}>
              {error}
            </p>
          </div>
        )}

        <div className="mb-6">
          <label className="block mb-3" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
            PICK YOUR CAT
          </label>
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 8 }, (_, i) => (
              <button
                key={i}
                onClick={() => setSelectedCat(i.toString())}
                className={`p-3 rounded-xl transition-all transform hover:scale-110 ${
                  selectedCat === i.toString() ? 'ring-4 ring-purple-500' : 'hover:bg-gray-100'
                }`}
                style={{ border: '3px solid #000' }}
              >
                <CatDoodle variant={i} color={selectedColor} size={50} />
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <label className="block mb-3" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
            PICK YOUR COLOR
          </label>
          <div className="grid grid-cols-6 gap-2">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => setSelectedColor(color)}
                className={`w-12 h-12 rounded-lg transition-transform hover:scale-110 ${
                  selectedColor === color ? 'ring-4 ring-black' : ''
                }`}
                style={{ backgroundColor: color, border: '3px solid #000' }}
              />
            ))}
          </div>
        </div>

        <div className="mb-6">
          <label className="block mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
            USERNAME
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter username..."
            className="w-full px-4 py-3 rounded-xl outline-none"
            style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px', border: '3px solid #000' }}
          />
        </div>

        <div className="mb-6">
          <label className="block mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
            EMAIL
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter email..."
            className="w-full px-4 py-3 rounded-xl outline-none"
            style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px', border: '3px solid #000' }}
          />
        </div>

        <div className="mb-6">
          <label className="block mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
            PASSWORD
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password..."
            className="w-full px-4 py-3 rounded-xl outline-none"
            style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px', border: '3px solid #000' }}
          />
        </div>

        <div className="mb-6">
          <label className="block mb-2" style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px' }}>
            CONFIRM PASSWORD
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm password..."
            className="w-full px-4 py-3 rounded-xl outline-none"
            style={{ fontFamily: 'var(--font-pixel-large)', fontSize: '16px', border: '3px solid #000' }}
          />
        </div>

        <button
          onClick={handleSignup}
          disabled={!username.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()}
          className="w-full py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
          style={{ fontFamily: 'var(--font-pixel)', fontSize: '16px', border: '4px solid #000' }}
        >
          START YOUR JOURNEY
        </button>
      </div>
    </div>
  );
}