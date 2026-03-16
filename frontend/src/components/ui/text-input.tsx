import React from 'react';

type TextInputProps = {
    placeholder: string;
    disabled?: boolean;
    value?: string;
    onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onKeyPress?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
};

export function TextInput({
    placeholder,
    disabled = false,
    value,
    onChange,
    onKeyPress
}: TextInputProps) {
    return (
        <input
            type="text"
            placeholder={placeholder}
            value={value}
            onChange={onChange}
            onKeyPress={onKeyPress}
            className="w-full rounded-md border border-zinc-500/40 bg-zinc-900/60 text-zinc-100 placeholder-zinc-400 px-3 py-2 text-sm focus:border-sky-400 focus:ring-1 focus:ring-sky-400 transition disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={disabled}
        />
    );
}
