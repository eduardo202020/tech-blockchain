import React from 'react';

type ActionButtonProps = {
    label: string;
    disabled?: boolean;
    onClick?: () => void;
    type?: 'button' | 'submit' | 'reset';
    className?: string;
};

export function ActionButton({
    label,
    disabled = false,
    onClick,
    type = 'button',
    className = ''
}: ActionButtonProps) {
    return (
        <button
            type={type}
            onClick={onClick}
            className={`rounded-md border border-zinc-500/40 bg-sky-700/80 text-zinc-100 px-4 py-2 text-sm font-semibold shadow hover:bg-sky-600/90 focus:outline-none focus:ring-2 focus:ring-sky-400 transition disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:bg-sky-700/80 ${className}`}
            disabled={disabled}
        >
            {label}
        </button>
    );
}
