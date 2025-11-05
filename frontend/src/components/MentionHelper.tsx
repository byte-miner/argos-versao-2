import React from 'react';
import { User } from '../types';

interface MentionHelperProps {
    users: User[];
    onInsert: (mention: string) => void;
    query?: string | null;
}

const MentionHelper: React.FC<MentionHelperProps> = ({ users, onInsert, query }) => {
    if (!query) {
        return null;
    }

    const normalizedQuery = query.toLowerCase();

    const filtered = users
        .filter(user => {
            const alias = user.mentionAlias ?? user.name;
            return alias.toLowerCase().includes(normalizedQuery);
        })
        .slice(0, 8);

    if (filtered.length === 0) {
        return null;
    }

    return (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <span>Mencionar:</span>
            {filtered.map(user => (
                <button
                    key={user.id}
                    type="button"
                    onClick={() => onInsert(`@${user.mentionAlias ?? user.name}`)}
                    className="rounded-full bg-gray-100 px-2 py-1 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                    @{user.mentionAlias ?? user.name}
                </button>
            ))}
        </div>
    );
};

export default MentionHelper;
