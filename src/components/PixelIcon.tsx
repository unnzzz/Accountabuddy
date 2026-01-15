interface PixelIconProps {
  type: 'trending' | 'calendar' | 'pen' | 'book' | 'star' | 'bell';
  size?: number;
  className?: string;
}

export default function PixelIcon({ type, size = 28, className = '' }: PixelIconProps) {
  const renderIcon = () => {
    switch (type) {
      case 'trending':
        // Trending up arrow - pixel art style
        return (
          <svg width={size} height={size} viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            <rect x="20" y="4" width="4" height="4" fill="currentColor"/>
            <rect x="16" y="8" width="4" height="4" fill="currentColor"/>
            <rect x="12" y="12" width="4" height="4" fill="currentColor"/>
            <rect x="8" y="16" width="4" height="4" fill="currentColor"/>
            <rect x="4" y="20" width="4" height="4" fill="currentColor"/>
            <rect x="20" y="8" width="4" height="4" fill="currentColor"/>
            <rect x="20" y="12" width="4" height="4" fill="currentColor"/>
            <rect x="16" y="4" width="4" height="4" fill="currentColor"/>
          </svg>
        );
      
      case 'calendar':
        // Calendar - pixel art style
        return (
          <svg width={size} height={size} viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            <rect x="4" y="6" width="20" height="18" fill="currentColor"/>
            <rect x="6" y="8" width="16" height="14" fill="white"/>
            <rect x="8" y="4" width="3" height="4" fill="currentColor"/>
            <rect x="17" y="4" width="3" height="4" fill="currentColor"/>
            <rect x="6" y="12" width="16" height="2" fill="currentColor"/>
            <rect x="8" y="15" width="3" height="3" fill="currentColor"/>
            <rect x="13" y="15" width="3" height="3" fill="currentColor"/>
            <rect x="18" y="15" width="3" height="3" fill="currentColor"/>
            <rect x="8" y="19" width="3" height="3" fill="currentColor"/>
            <rect x="13" y="19" width="3" height="3" fill="currentColor"/>
          </svg>
        );
      
      case 'pen':
        // Pen/Pencil - pixel art style
        return (
          <svg width={size} height={size} viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            <rect x="18" y="4" width="4" height="4" fill="currentColor"/>
            <rect x="16" y="8" width="4" height="4" fill="currentColor"/>
            <rect x="14" y="10" width="4" height="4" fill="currentColor"/>
            <rect x="12" y="12" width="4" height="4" fill="currentColor"/>
            <rect x="10" y="14" width="4" height="4" fill="currentColor"/>
            <rect x="8" y="16" width="4" height="4" fill="currentColor"/>
            <rect x="6" y="18" width="4" height="4" fill="currentColor"/>
            <rect x="4" y="20" width="4" height="4" fill="currentColor"/>
            <rect x="20" y="6" width="4" height="4" fill="currentColor"/>
          </svg>
        );
      
      case 'book':
        // Book - pixel art style
        return (
          <svg width={size} height={size} viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            <rect x="6" y="4" width="16" height="20" fill="currentColor"/>
            <rect x="8" y="6" width="12" height="16" fill="white"/>
            <rect x="13" y="4" width="2" height="20" fill="currentColor"/>
            <rect x="10" y="9" width="3" height="2" fill="currentColor"/>
            <rect x="10" y="13" width="3" height="2" fill="currentColor"/>
            <rect x="10" y="17" width="3" height="2" fill="currentColor"/>
            <rect x="16" y="9" width="3" height="2" fill="currentColor"/>
            <rect x="16" y="13" width="3" height="2" fill="currentColor"/>
            <rect x="16" y="17" width="3" height="2" fill="currentColor"/>
          </svg>
        );
      
      case 'star':
        // Star - pixel art style
        return (
          <svg width={size} height={size} viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            <rect x="12" y="4" width="4" height="4" fill="currentColor"/>
            <rect x="10" y="8" width="8" height="4" fill="currentColor"/>
            <rect x="4" y="12" width="20" height="4" fill="currentColor"/>
            <rect x="8" y="16" width="12" height="4" fill="currentColor"/>
            <rect x="6" y="20" width="4" height="4" fill="currentColor"/>
            <rect x="18" y="20" width="4" height="4" fill="currentColor"/>
          </svg>
        );
      
      case 'bell':
        // Bell - pixel art style
        return (
          <svg width={size} height={size} viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            {/* Bell top */}
            <rect x="12" y="4" width="4" height="4" fill="currentColor"/>
            {/* Bell body */}
            <rect x="10" y="8" width="8" height="4" fill="currentColor"/>
            <rect x="8" y="12" width="12" height="4" fill="currentColor"/>
            <rect x="6" y="16" width="16" height="4" fill="currentColor"/>
            {/* Bell bottom rim */}
            <rect x="4" y="20" width="20" height="2" fill="currentColor"/>
            {/* Bell clapper */}
            <rect x="12" y="22" width="4" height="4" fill="currentColor"/>
          </svg>
        );
    }
  };

  return renderIcon();
}