import React from 'react';
import { cn } from '../../lib/utils';

// Fix: Switched to using React.ComponentProps to correctly type props like className, children, and key, resolving multiple type errors across the application.
type CardProps = React.ComponentProps<'div'>;

const Card = ({ className, children, ...props }: CardProps) => (
    <div className={cn('bg-white dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700/50 shadow-md', className)} {...props}>
        {children}
    </div>
);

// Fix: Switched to using React.ComponentProps for consistent and correct prop typing.
type CardHeaderProps = React.ComponentProps<'div'>;

const CardHeader = ({ className, children, ...props }: CardHeaderProps) => (
    <div className={cn('p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center', className)} {...props}>
        {children}
    </div>
);

// Fix: Switched to using React.ComponentProps to match the underlying element and correctly type props.
type CardTitleProps = React.ComponentProps<'h3'>;

const CardTitle = ({ className, children, ...props }: CardTitleProps) => (
    <h3 className={cn('text-lg font-medium text-gray-800 dark:text-gray-200', className)} {...props}>
        {children}
    </h3>
);

// Fix: Switched to using React.ComponentProps for consistent and correct prop typing.
type CardContentProps = React.ComponentProps<'div'>;

const CardContent = ({ className, children, ...props }: CardContentProps) => (
    <div className={cn('p-4', className)} {...props}>
        {children}
    </div>
);


export { Card, CardHeader, CardTitle, CardContent };