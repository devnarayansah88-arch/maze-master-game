import React from 'react';

export const MazeMasterLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div className="flex flex-col items-center text-center select-none">
      <svg
        width={compact ? 42 : 68}
        height={compact ? 42 : 68}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={
          compact
            ? 'mb-2'
            : 'mb-3 [@media(max-height:500px)]:w-10 [@media(max-height:500px)]:h-10 [@media(max-height:500px)]:mb-1'
        }
      >
        <rect
          x="5"
          y="5"
          width="54"
          height="54"
          rx="10"
          fill="#1b1511"
          stroke="#d4a652"
          strokeWidth="2.5"
        />
        {/* Maze paths & walls */}
        <path
          d="M16 48V16H36V28H24V36H48V48H32"
          stroke="#d4a652"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M48 16V28"
          stroke="#f87171"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="48" cy="18" r="3.5" fill="#f87171" />
        <circle cx="16" cy="46" r="3.5" fill="#60a5fa" />
      </svg>

      <h1
        className={`font-display font-extrabold tracking-[0.14em] text-[#f8f1e5] leading-none ${
          compact
            ? 'text-2xl'
            : 'text-[clamp(2rem,5.5vw,3.35rem)] [@media(max-height:500px)]:text-[1.65rem]'
        }`}
        style={{ textShadow: '0 4px 24px rgba(0,0,0,0.85)' }}
      >
        MAZE MASTER
      </h1>
      <div className="flex items-center gap-3 mt-2.5 [@media(max-height:500px)]:mt-1 [@media(max-height:500px)]:gap-2">
        <span className="h-px w-7 [@media(max-height:500px)]:w-5 bg-[#d4a652]/70" aria-hidden="true" />
        <span className="text-[12px] sm:text-[13px] [@media(max-height:500px)]:text-[10px] font-medium tracking-[0.2em] text-[#d4a652]">
          THE ULTIMATE MAZE BATTLE
        </span>
        <span className="h-px w-7 [@media(max-height:500px)]:w-5 bg-[#d4a652]/70" aria-hidden="true" />
      </div>
    </div>
  );
};
