type Props = {
    password: string;
    id: string;
};

export default function PasswordRequirements({ password, id }: Props) {
    const requirements = [
        {
            label: 'At least 8 characters',
            isMet: Array.from(password).length >= 8,
        },
        {
            label: 'At least one uppercase and one lowercase letter',
            isMet: /\p{Lu}/u.test(password) && /\p{Ll}/u.test(password),
        },
        {
            label: 'At least one number',
            isMet: /\p{N}/u.test(password),
        },
        {
            label: 'At least one special character or symbol',
            isMet: /[\p{Z}\p{S}\p{P}]/u.test(password),
        },
    ];

    return (
        <div id={id} className="space-y-1 text-xs text-muted-foreground">
            <p>Password requirements:</p>
            <ul className="grid gap-1 sm:grid-cols-2">
                {requirements.map(({ label, isMet }) => (
                    <li key={label} className="flex items-center gap-2">
                        <span aria-hidden="true">{isMet ? '✓' : '○'}</span>
                        <span>{label}</span>
                        <span className="font-medium">
                            {isMet ? 'Met' : 'Not met'}
                        </span>
                    </li>
                ))}
            </ul>
            <p>Spaces are preserved as entered.</p>
        </div>
    );
}
