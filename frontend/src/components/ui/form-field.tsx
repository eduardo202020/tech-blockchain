import { ReactNode } from "react";

type FormFieldProps = {
    label: string;
    children: ReactNode;
};

export function FormField({ label, children }: FormFieldProps) {
    return (
        <div className="space-y-2">
            <label className="block text-sm font-medium">{label}</label>
            {children}
        </div>
    );
}
