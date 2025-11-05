import { useCallback, useEffect, useState } from 'react';
import api from '../lib/api';
import { User } from '../types';

type UsersState = {
    users: User[];
    loading: boolean;
    error: string | null;
    refresh: () => Promise<void>;
};

export const useUsers = (): UsersState => {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await api.get<User[]>('/users/options');
            setUsers(response.data);
        } catch (error) {
            console.error('Falha ao carregar usuários', error);
            setError('Não foi possível carregar a lista de responsáveis.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchUsers();
    }, [fetchUsers]);

    return {
        users,
        loading,
        error,
        refresh: fetchUsers,
    };
};

export default useUsers;
