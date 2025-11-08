import React, { useEffect } from 'react';
import { randomUUID } from '../../lib/randomUUID';
import { Icons } from '../icons/Icons';
import { cn } from '../../lib/utils';

export type ToastVariant = 'success' | 'info' | 'warning' | 'error';

export type ToastMessage = {
    id: string;
    title: string;
    description?: string;
    variant?: ToastVariant;
};

type ToastProps = ToastMessage & {
    onDismiss: (id: string) => void;
    duration?: number;
};

const variantStyles: Record<ToastVariant, string> = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-900/40 dark:text-emerald-100',
    info: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-900/40 dark:text-sky-100',
    warning: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-900/40 dark:text-amber-100',
    error: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-900/40 dark:text-rose-100',
};

const Toast: React.FC<ToastProps> = ({ id, title, description, variant = 'info', onDismiss, duration = 4000 }) => {
    useEffect(() => {
        const timeout = setTimeout(() => onDismiss(id), duration);
        return () => clearTimeout(timeout);
    }, [duration, id, onDismiss]);

    return (
        <div
            className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ring-1 ring-black/5 backdrop-blur-sm transition-all',
                variantStyles[variant]
            )}
        >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/40 text-current dark:bg-white/10">
                {variant === 'success' && <Icons.CheckCircle className="h-4 w-4" />}
                {variant === 'info' && <Icons.Info className="h-4 w-4" />}
                {variant === 'warning' && <Icons.Alertas className="h-4 w-4" />}
                {variant === 'error' && <Icons.AlertTriangle className="h-4 w-4" />}
            </span>
            <div className="flex-1 text-sm">
                <p className="font-semibold leading-tight">{title}</p>
                {description && <p className="text-xs opacity-80">{description}</p>}
            </div>
            <button
                type="button"
                onClick={() => onDismiss(id)}
                className="rounded-full p-1 text-sm opacity-70 transition hover:opacity-100"
                aria-label="Fechar notificação"
            >
                <Icons.X className="h-4 w-4" />
            </button>
        </div>
    );
};

type ToasterProps = {
    toasts: ToastMessage[];
    onDismiss: (id: string) => void;
};

export const Toaster: React.FC<ToasterProps> = ({ toasts, onDismiss }) => {
    if (toasts.length === 0) {
        return null;
    }

    return (
        <div className="pointer-events-none fixed inset-0 z-[120] flex flex-col items-end gap-3 px-4 py-6 sm:px-6">
            {toasts.map(toast => (
                <Toast key={toast.id} {...toast} onDismiss={onDismiss} />
            ))}
        </div>
    );
};

export const useToastState = () => {
    const [toasts, setToasts] = React.useState<ToastMessage[]>([]);

    const addToast = React.useCallback((toast: Omit<ToastMessage, 'id'>) => {
        setToasts(current => [...current, { id: randomUUID(), ...toast }]);
    }, []);

    const removeToast = React.useCallback((id: string) => {
        setToasts(current => current.filter(toast => toast.id !== id));
    }, []);

    return { toasts, addToast, removeToast };
};

export default Toast;
