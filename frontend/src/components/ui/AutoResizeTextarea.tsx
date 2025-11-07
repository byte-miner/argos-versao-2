import React, { useLayoutEffect, useRef } from 'react';
import { cn } from '../../lib/utils';

type AutoResizeTextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
    minRows?: number;
    maxRows?: number;
};

const AutoResizeTextarea = React.forwardRef<HTMLTextAreaElement, AutoResizeTextareaProps>(
    ({ className, minRows = 1, maxRows, onChange, onInput, ...props }, forwardedRef) => {
        const innerRef = useRef<HTMLTextAreaElement | null>(null);

        const resize = () => {
            if (typeof window === 'undefined') {
                return;
            }
            const textarea = innerRef.current;
            if (!textarea) {
                return;
            }

            textarea.style.height = 'auto';
            const borderOffset = textarea.offsetHeight - textarea.clientHeight;

            let nextHeight = textarea.scrollHeight;

            if (maxRows && textarea.scrollHeight) {
                const computedStyle = window.getComputedStyle(textarea);
                const lineHeight = parseFloat(computedStyle.lineHeight);
                if (lineHeight) {
                    const maxHeight = maxRows * lineHeight + borderOffset;
                    nextHeight = Math.min(nextHeight, maxHeight);
                }
            }

            textarea.style.height = `${nextHeight}px`;
        };

        useLayoutEffect(() => {
            resize();
        }, [props.value]);

        useLayoutEffect(() => {
            resize();
        }, []);

        return (
            <textarea
                {...props}
                ref={element => {
                    innerRef.current = element;

                    if (typeof forwardedRef === 'function') {
                        forwardedRef(element);
                    } else if (forwardedRef) {
                        (forwardedRef as React.MutableRefObject<HTMLTextAreaElement | null>).current = element;
                    }
                }}
                rows={minRows}
                className={cn('resize-none overflow-hidden', className)}
                onChange={event => {
                    resize();
                    onChange?.(event);
                }}
                onInput={event => {
                    resize();
                    onInput?.(event);
                }}
            />
        );
    }
);

AutoResizeTextarea.displayName = 'AutoResizeTextarea';

export default AutoResizeTextarea;
