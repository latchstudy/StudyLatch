import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/helpers';

interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | 'primary'
    | 'secondary'
    | 'danger'
    | 'outline'
    | 'ghost'
    | 'white'
    | 'marigold'
    | 'inkGhost';

  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

const variantClasses = {
  primary:
    'bg-[#064E3B] text-white hover:bg-[#047857] focus:ring-[#047857]',

  secondary:
    'bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-gray-400',

  danger:
    'bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-500',

  outline:
    'border border-gray-300 text-gray-700 hover:bg-gray-50 focus:ring-[#047857]',

  ghost:
    'text-gray-600 hover:bg-gray-100 focus:ring-gray-400',

  white:
    'bg-white text-[#064E3B] hover:bg-[#EDF6ED] focus:ring-white',

  marigold:
    'bg-[#064E3B] text-white hover:bg-[#047857] focus:ring-[#064E3B]',

  inkGhost:
    'text-[#102A25] hover:bg-[#EDF6ED] focus:ring-[#102A25]',
};

const sizeClasses = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon,
  children,
  className,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : icon ? (
        <span className="h-4 w-4">{icon}</span>
      ) : null}

      {children}
    </button>
  );
}
