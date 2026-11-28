import React from 'react';

interface MaterialIconProps {
  name: string;
  size?: number;
  className?: string;
}

export function MaterialIcon({
  name,
  size = 18,
  className = '',
}: MaterialIconProps) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined ${className}`.trim()}
      style={{ fontSize: `${size}px` }}
    >
      {name}
    </span>
  );
}
