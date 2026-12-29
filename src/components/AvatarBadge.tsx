import React from 'react';
import { AVATAR_OPTIONS } from '../game/progression';

export interface AvatarBadgeProps {
  avatarId: string;
  size?: number;
  className?: string;
}

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  avatarId,
  size = 40,
  className = '',
}) => {
  const option = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];

  const renderIcon = () => {
    switch (option.id) {
      case 'crown':
        return (
          <path
            d="M6 17l1.5-8 4.5 4 4.5-4L18 17H6zm0 2h12v1.5H6V19z"
            fill={option.primary}
            stroke="#17120e"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
        );
      case 'knight':
        return (
          <path
            d="M8 19v-2l1.5-1.5V12L7.5 11 9 7.5 13 5l1.5 1.5c1.5.5 2.5 2 2.5 4 0 1.8-.8 3.2-2 4.2V16l1.5 1.5V19H8zm4-10.5a1 1 0 100-2 1 1 0 000 2z"
            fill={option.primary}
            stroke="#17120e"
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
        );
      case 'phoenix':
        return (
          <path
            d="M12 5c1.2 2.2 1.2 4 0 5.5 2-1 4.2-2.2 5.5-4-.2 3.2-1.8 5.4-4 6.5 1.4.3 2.5 1.2 3 2.5-1.6-.4-3-.2-4.5.8V19h-1v-2.7c-1.5-1-2.9-1.2-4.5-.8.5-1.3 1.6-2.2 3-2.5-2.2-1.1-3.8-3.3-4-6.5 1.3 1.8 3.5 3 5.5 4-1.2-1.5-1.2-3.3 0-5.5z"
            fill={option.primary}
            stroke="#17120e"
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
        );
      case 'compass':
        return (
          <g>
            <circle cx="12" cy="12" r="6.5" fill="none" stroke={option.primary} strokeWidth="1.4" />
            <polygon points="12,7 14,12 12,17 10,12" fill={option.primary} />
            <circle cx="12" cy="12" r="1.2" fill="#17120e" />
          </g>
        );
      case 'owl':
        return (
          <g>
            <path
              d="M7 9l2-3 3 2 3-2 2 3c.6 1.2.8 2.6.6 4.2-.3 2.8-2.3 5-5.6 5.3-3.3-.3-5.3-2.5-5.6-5.3-.2-1.6 0-3 .6-4.2z"
              fill={option.primary}
              stroke="#17120e"
              strokeWidth="0.5"
            />
            <circle cx="9.8" cy="11.2" r="1.4" fill="#17120e" />
            <circle cx="14.2" cy="11.2" r="1.4" fill="#17120e" />
            <polygon points="12,12.5 13.1,14.2 10.9,14.2" fill="#17120e" />
          </g>
        );
      case 'shield':
        return (
          <path
            d="M12 4.5l6.5 2.6v5c0 4-2.8 6.9-6.5 8-3.7-1.1-6.5-4-6.5-8v-5L12 4.5zm0 3.2v9.4c2.1-.9 3.6-2.7 3.8-5V8.9L12 7.7z"
            fill={option.primary}
            stroke="#17120e"
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
        );
      case 'star':
        return (
          <polygon
            points="12,4.5 14.2,9.3 19.4,9.9 15.5,13.5 16.6,18.7 12,16.1 7.4,18.7 8.5,13.5 4.6,9.9 9.8,9.3"
            fill={option.primary}
            stroke="#17120e"
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
        );
      case 'flame':
      default:
        return (
          <path
            d="M12.6 4.5c.8 2.4 3.4 4.1 4.2 7.2.6 2.6-.7 5.5-3.1 6.7-2.6 1.3-5.9.2-6.9-2.5-.8-2.2 0-4.8 1.9-6.6.1 1.2.6 2.2 1.4 2.7-.2-2.8 1-5.4 2.5-7.5z"
            fill={option.primary}
            stroke="#17120e"
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 rounded-full ${className}`}
      aria-label={option.label}
      role="img"
    >
      <circle cx="12" cy="12" r="11" fill={option.accent} stroke={option.primary} strokeWidth="1.5" />
      <circle cx="12" cy="12" r="9" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.6" />
      {renderIcon()}
    </svg>
  );
};
