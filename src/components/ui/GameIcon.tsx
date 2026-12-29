import React from 'react';

interface GameIconProps {
  src: string;
  alt: string;
  className?: string;
  rounded?: string;
}

export function GameIcon({ src, alt, className = 'w-10 h-10', rounded = 'rounded-xl' }: GameIconProps) {
  return (
    <div className={`${className} ${rounded} overflow-hidden shrink-0 bg-[#051636] flex items-center justify-center`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
        draggable={false}
      />
    </div>
  );
}
