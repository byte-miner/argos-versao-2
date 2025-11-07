import React from 'react';
import { cn } from '../../lib/utils';

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-shimmer rounded-lg bg-gradient-to-r from-gray-200/80 via-gray-100/80 to-gray-200/80', className)}
      {...props}
    />
  );
}

export { Skeleton };
