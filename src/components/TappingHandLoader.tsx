import React from 'react';

export const TappingHandLoader: React.FC<{
  scale?: number;
  label?: string;
  className?: string;
}> = ({ scale = 1, label, className = '' }) => {
  const widthPx = Math.round(168 * scale);
  const heightPx = Math.round(78 * scale);

  return (
    <div
      role="status"
      aria-label={label ?? 'Loading'}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: widthPx, height: heightPx }}
    >
      <div
        className="flex items-center justify-center"
        style={{
          width: 168,
          height: 78,
          transform: scale !== 1 ? `scale(${scale})` : undefined,
          transformOrigin: 'center center',
        }}
      >
        <div className="uiverse-hand" aria-hidden="true">
          <div className="uiverse-finger" />
          <div className="uiverse-finger" />
          <div className="uiverse-finger" />
          <div className="uiverse-finger" />
          <div className="uiverse-palm" />
          <div className="uiverse-thumb" />
        </div>
      </div>
    </div>
  );
};
