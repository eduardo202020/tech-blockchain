import React from 'react';

type SelectOption = {
    value: string;
    label: string;
};

type SelectFieldProps = {
    options: string[] | SelectOption[];
    disabled?: boolean;
    value?: string;
    onChange?: (value: string) => void;
};

export function SelectField({
    options,
    disabled = false,
    value,
    onChange
}: SelectFieldProps) {
    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        if (onChange) {
            onChange(e.target.value);
        }
    };

    const normalizedOptions: SelectOption[] = options.map(option => {
        if (typeof option === 'string') {
            return { value: option, label: option };
        }
        return option;
    });

    return (
        <select
            className="w-full rounded-md border border-zinc-500/40 bg-zinc-900/60 text-zinc-100 placeholder-zinc-400 px-3 py-2 text-sm focus:border-sky-400 focus:ring-1 focus:ring-sky-400 transition disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={disabled}
            value={value || ''}
            onChange={handleChange}
        >
            <option value="" disabled>
                Selecciona una opción
            </option>
            {normalizedOptions.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    );
}
