type SectionHeaderProps = {
    title: string;
    description: string;
};

export function SectionHeader({ title, description }: SectionHeaderProps) {
    return (
        <div className="space-y-2">
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="text-sm text-zinc-400">{description}</p>
        </div>
    );
}
