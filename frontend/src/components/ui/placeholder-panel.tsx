import { ReactNode } from "react";

type PlaceholderPanelProps = {
    children: ReactNode;
};

export function PlaceholderPanel({ children }: PlaceholderPanelProps) {
    return (
        <div className="rounded-2xl border border-zinc-700/40 bg-zinc-900/60 shadow-xl backdrop-blur-md p-6">
            {children}
        </div>
    );
}
