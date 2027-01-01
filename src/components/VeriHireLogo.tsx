import { useId } from 'react';

export function VeriHireLogo({
  variant = 'light',
  size = 'md',
}: {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md';
}) {
  const gradId = useId();
  const iconSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textClass =
    variant === 'light'
      ? 'bg-gradient-to-r from-cyan-300 via-white to-violet-200 bg-clip-text text-transparent'
      : 'bg-gradient-to-r from-blue-900 via-indigo-700 to-teal-600 bg-clip-text text-transparent';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        className={`${iconSize} drop-shadow-[0_0_10px_rgba(6,182,212,0.45)]`}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${gradId}-shield`} x1="4" y1="3" x2="32" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="50%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
          <linearGradient id={`${gradId}-inner`} x1="8" y1="6" x2="28" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#f97316" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <path
          d="M18 2.5L5.5 7.5V16.6C5.5 24.3 10.8 31.3 18 33.5C25.2 31.3 30.5 24.3 30.5 16.6V7.5L18 2.5Z"
          fill={`url(#${gradId}-shield)`}
        />
        <path
          d="M18 5.2L8.2 9.1V16.4C8.2 22.5 12.4 28.2 18 30.1C23.6 28.2 27.8 22.5 27.8 16.4V9.1L18 5.2Z"
          fill={`url(#${gradId}-inner)`}
        />
        <path
          d="M12.6 18.2L16.3 21.9L23.8 14.1"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-display font-extrabold tracking-tight text-xl ${textClass}`}>
        VeriHire
      </span>
    </span>
  );
}
