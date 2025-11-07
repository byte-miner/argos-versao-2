import React from 'react';
import { cn } from '../../lib/utils';

// Fix: Switched to using React.ComponentProps to correctly type props like className, children, and key, resolving multiple type errors across the application.
type CardProps = React.ComponentProps<'div'>;

const Card = ({ className, children, ...props }: CardProps) => (
    <div className={cn('rounded-md border border-gray-200/80 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900', className)} {...props}>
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
    <h3 className={cn('text-base font-medium text-gray-800 dark:text-gray-200', className)} {...props}>
        {children}
    </h3>
);

// Fix: Switched to using React.ComponentProps for consistent and correct prop typing.
type CardContentProps = React.ComponentProps<'div'>;

const CardContent = ({ className, children, ...props }: CardContentProps) => (
    <div className={cn('p-3', className)} {...props}>
        {children}
    </div>
);


export { Card, CardHeader, CardTitle, CardContent };
