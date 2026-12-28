import React from 'react';

interface OryonLogoProps {
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}

export const OryonLogo: React.FC<OryonLogoProps> = ({
  size = 'md',
  animated = false,
  className = '',
}) => {
  const heightClass = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-14 w-14' : 'h-10 w-10';
  return (
    <div
      className={`group inline-flex items-center gap-3 select-none whitespace-nowrap shrink-0 ${
        animated ? 'oryon-logo-animated' : ''
      } ${className}`}
    >
      <span className="oryon-logo-float inline-flex shrink-0">
        <img
          src="/assets/aistudio/Log_tipo_ORYON_em_Alto_Contraste_f4154aa9.png"
          alt="ORYON"
          referrerPolicy="no-referrer"
          className={`oryon-logo-mark ${heightClass} rounded-lg object-cover shrink-0 bg-black`}
        />
      </span>
      <span
        className="font-display font-extrabold tracking-tight text-xl whitespace-nowrap"
        style={{ color: 'var(--oryon-text)' }}
      >
        ORYON
      </span>
    </div>
  );
};
