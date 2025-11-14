
import React from 'react';
import { cn } from '../../lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const baseClasses = 'inline-flex items-center justify-center gap-1.5 rounded-md font-medium leading-tight transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:pointer-events-none disabled:opacity-50';

    const variantClasses = {
      primary: 'bg-brand-blue text-white hover:bg-brand-blue/90 focus:ring-brand-blue/30 dark:bg-brand-blue/70',
      secondary: 'bg-gray-200 text-gray-800 hover:bg-gray-200 focus:ring-gray-300/60 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 dark:focus:ring-gray-600/60',
      ghost: 'text-gray-600 hover:bg-gray-100 focus:ring-gray-200/70',
      destructive: 'bg-brand-red text-white hover:bg-brand-red/90 focus:ring-brand-red/30',
    };

    const sizeClasses = {
      sm: 'h-7 px-2.5 text-xs',
      md: 'h-9 px-3.5 text-sm',
      lg: 'h-10 px-5 text-base',
    } as const;

    return (
      <button
        className={cn(baseClasses, variantClasses[variant], sizeClasses[size], className)}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export default Button;
