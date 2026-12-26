import { useId } from 'react';

interface NhmLogoProps {
  className?: string;
}

export function NhmLogo({ className = 'w-24 h-auto' }: NhmLogoProps) {
  const arcId = useId();
  return (
    <svg
      viewBox="0 0 220 180"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="National Health Mission West Bengal Logo"
    >
      <defs>
        <path id={arcId} d="M 32,126 A 78,78 0 0,1 188,126" />
      </defs>
      <text
        fontFamily="Arial, Helvetica, sans-serif"
        fontSize="14.5"
        fontWeight="bold"
        fill="#111111"
        letterSpacing="1.2"
      >
        <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">
          NATIONAL HEALTH MISSION
        </textPath>
      </text>
      <path d="M 42,138 A 68,68 0 0,1 178,138 Z" fill="#c8102e" />
      <g transform="translate(110, 92)">
        <circle cx="0" cy="0" r="8" fill="#ffd700" />
        <g stroke="#ffd700" strokeWidth="2" strokeLinecap="round">
          <line x1="0" y1="-15" x2="0" y2="-11" />
          <line x1="0" y1="11" x2="0" y2="15" />
          <line x1="-15" y1="0" x2="-11" y2="0" />
          <line x1="11" y1="0" x2="15" y2="0" />
          <line x1="-10.5" y1="-10.5" x2="-7.8" y2="-7.8" />
          <line x1="7.8" y1="7.8" x2="10.5" y2="10.5" />
          <line x1="-10.5" y1="10.5" x2="-7.8" y2="7.8" />
          <line x1="7.8" y1="-7.8" x2="10.5" y2="-10.5" />
        </g>
      </g>
      <g fill="#ffffff">
        <circle cx="80" cy="96" r="7" />
        <path d="M 70,106 Q 80,103 90,106 L 94,124 L 88,124 L 86,114 L 86,136 L 81,136 L 81,123 L 79,123 L 79,136 L 74,136 L 74,114 L 72,124 L 66,124 Z" />
        <circle cx="110" cy="112" r="5" />
        <path d="M 103,119 Q 110,117 117,119 L 119,136 L 112,136 L 111,129 L 109,129 L 108,136 L 101,136 Z" />
        <circle cx="140" cy="98" r="6.8" />
        <path d="M 131,108 Q 140,105 149,108 L 154,136 L 126,136 Z" />
      </g>
      <text
        x="110"
        y="162"
        textAnchor="middle"
        fontFamily="'Noto Sans Bengali', 'Nirmala UI', Arial, sans-serif"
        fontSize="16"
        fontWeight="bold"
        fill="#111111"
      >
        জাতীয় স্বাস্থ্য মিশন
      </text>
    </svg>
  );
}
