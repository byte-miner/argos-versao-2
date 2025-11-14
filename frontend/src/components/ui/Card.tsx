import React from 'react';
import { cn } from '../../lib/utils';

// Fix: Switched to using React.ComponentProps to correctly type props like className, children, and key, resolving multiple type errors across the application.
type CardProps = React.ComponentProps<'div'>;

const Card = ({ className, children, ...props }: CardProps) => (
    <div className={cn('rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#1C222D]', className)} {...props}>
        {children}
    </div>
);

// Fix: Switched to using React.ComponentProps for consistent and correct prop typing.
type CardHeaderProps = React.ComponentProps<'div'>;

const CardHeader = ({ className, children, ...props }: CardHeaderProps) => (
    <div className={cn('flex items-center justify-between border-b border-gray-200/80 p-3 dark:border-gray-700', className)} {...props}>
        {children}
    </div>
);

// Fix: Switched to using React.ComponentProps to match the underlying element and correctly type props.
type CardTitleProps = React.ComponentProps<'h3'>;

const CardTitle = ({ className, children, ...props }: CardTitleProps) => (
    <h3 className={cn('text-base font-bold text-gray-800 dark:text-gray-300', className)} {...props}>
        {children}
    </h3>
);

// Fix: Switched to using React.ComponentProps for consistent and correct prop typing.
type CardContentProps = React.ComponentProps<'div'>;

const CardContent = ({ className, children, ...props }: CardContentProps) => (
    <div className={cn(className)} {...props}>
        {children}
    </div>
);


export { Card, CardHeader, CardTitle, CardContent };
