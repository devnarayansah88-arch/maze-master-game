import React from 'react';
import { Lock, RotateCcw, Unlock, ZoomIn, ZoomOut } from 'lucide-react';

export interface CameraControlsProps {
  cameraLocked: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleLock: () => void;
  onResetCamera: () => void;
  orientation?: 'vertical' | 'horizontal';
  className?: string;
}

export const CameraControls: React.FC<CameraControlsProps> = ({
  cameraLocked,
  onZoomIn,
  onZoomOut,
  onToggleLock,
  onResetCamera,
  orientation = 'vertical',
  className = '',
}) => {
  const isVertical = orientation === 'vertical';

  const containerClasses = isVertical
    ? 'flex flex-col items-center gap-1 p-1 rounded-2xl'
    : 'flex flex-row items-center gap-1 p-1 rounded-xl';

  const btnBase =
    'min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] [@media(max-height:500px)]:min-w-[34px] [@media(max-height:500px)]:min-h-[34px] rounded-xl flex items-center justify-center transition active:scale-95 shrink-0';

  const normalBtn =
    'text-[#f2ece4] hover:bg-white/12 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent cursor-pointer';

  const lockBtn = cameraLocked
    ? 'bg-[#d4a652] text-[#17120e] hover:bg-[#e1b664] shadow-[0_0_0_1px_rgba(255,243,196,0.45)] cursor-pointer'
    : 'text-[#d9cfc0] hover:bg-white/12 border border-white/12 cursor-pointer';

  return (
    <div
      role="group"
      aria-label="Camera controls"
      data-testid="camera-controls"
      data-camera-lock-state={cameraLocked ? 'on' : 'off'}
      className={`pointer-events-auto border shadow-[0_8px_28px_rgba(0,0,0,0.58)] ${
        cameraLocked ? 'border-[#d4a652]/65' : 'border-[#d4a652]/25'
      } ${containerClasses} ${className}`}
      style={{ backgroundColor: 'rgba(20, 16, 13, 0.92)' }}
    >
      {/* Zoom In (+) */}
      <button
        type="button"
        disabled={cameraLocked}
        onClick={(e) => {
          e.currentTarget.blur();
          onZoomIn();
        }}
        aria-label="Zoom in camera"
        title={cameraLocked ? 'Unlock camera to zoom in' : 'Zoom In (+)'}
        className={`${btnBase} ${normalBtn}`}
      >
        <ZoomIn className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
      </button>

      {/* Zoom Out (-) */}
      <button
        type="button"
        disabled={cameraLocked}
        onClick={(e) => {
          e.currentTarget.blur();
          onZoomOut();
        }}
        aria-label="Zoom out camera"
        title={cameraLocked ? 'Unlock camera to zoom out' : 'Zoom Out (-)'}
        className={`${btnBase} ${normalBtn}`}
      >
        <ZoomOut className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
      </button>

      <div
        className={isVertical ? 'w-6 h-px bg-white/15 my-0.5' : 'w-px h-6 bg-white/15 mx-0.5'}
        aria-hidden="true"
      />

      {/* Camera Lock ON/OFF Toggle */}
      <button
        type="button"
        aria-pressed={cameraLocked}
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleLock();
        }}
        aria-label={
          cameraLocked
            ? 'Camera Lock is ON. Tap to unlock camera'
            : 'Camera Lock is OFF. Tap to lock camera'
        }
        title={
          cameraLocked
            ? 'Camera Lock ON (L) — Camera fixed in place'
            : 'Camera Lock OFF (L) — Tap to freeze camera'
        }
        className={`${btnBase} ${
          isVertical ? 'flex-col gap-0.5 px-1 py-1' : 'flex-row gap-1 px-2'
        } ${lockBtn}`}
      >
        {cameraLocked ? (
          <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        ) : (
          <Unlock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        )}
        <span className="text-[10px] font-bold tracking-wide leading-none whitespace-nowrap">
          {cameraLocked ? 'ON' : 'OFF'}
        </span>
      </button>

      {/* Reset Camera */}
      <button
        type="button"
        disabled={cameraLocked}
        onClick={(e) => {
          e.currentTarget.blur();
          onResetCamera();
        }}
        aria-label={cameraLocked ? 'Reset camera (unlock camera first)' : 'Reset camera'}
        title={cameraLocked ? 'Unlock camera to reset view' : 'Reset Camera'}
        className={`${btnBase} ${normalBtn}`}
      >
        <RotateCcw className="w-4 h-4" />
      </button>
    </div>
  );
};
