import React from 'react';
import { cn } from '../../lib/utils';

// Fix: Switched to using React.ComponentProps to correctly type props like className, children, and key, resolving multiple type errors across the application.
type CardProps = React.ComponentProps<'div'>;

const Card = ({ className, children, ...props }: CardProps) => (
    <div
        className={cn(
            'rounded-2xl border border-white/70 bg-white/80 shadow-xl shadow-gray-200/40 backdrop-blur-sm transition-shadow dark:border-gray-700/70 dark:bg-gray-900/70 dark:shadow-none',
            className
        )}
        {...props}
    >
        {children}
    </div>
);

// Fix: Switched to using React.ComponentProps for consistent and correct prop typing.
type CardHeaderProps = React.ComponentProps<'div'>;

const CardHeader = ({ className, children, ...props }: CardHeaderProps) => (
    <div
        className={cn(
            'flex items-center justify-between gap-3 rounded-t-2xl border-b border-white/60 bg-white/40 px-6 py-4 backdrop-blur-sm dark:border-gray-700/60 dark:bg-gray-900/40',
            className
        )}
        {...props}
    >
        {children}
    </div>
);

// Fix: Switched to using React.ComponentProps to match the underlying element and correctly type props.
type CardTitleProps = React.ComponentProps<'h3'>;

const CardTitle = ({ className, children, ...props }: CardTitleProps) => (
    <h3 className={cn('text-lg font-semibold tracking-tight text-brand-ink dark:text-gray-100', className)} {...props}>
        {children}
    </h3>
);

// Fix: Switched to using React.ComponentProps for consistent and correct prop typing.
type CardContentProps = React.ComponentProps<'div'>;

const CardContent = ({ className, children, ...props }: CardContentProps) => (
    <div className={cn('px-6 py-5', className)} {...props}>
        {children}
    </div>
);


export { Card, CardHeader, CardTitle, CardContent };
