import { ReactNode } from "react";

type InfoCardProps = {
    title: string;
    children: ReactNode;
};

export function InfoCard({ title, children }: InfoCardProps) {
    return (
        <article className="rounded-2xl border border-zinc-700/40 bg-zinc-900/60 shadow-xl backdrop-blur-md p-5">
            <h2 className="text-base font-semibold text-zinc-100">{title}</h2>
            <div className="mt-2 text-sm text-zinc-300">{children}</div>
        </article>
    );
}
