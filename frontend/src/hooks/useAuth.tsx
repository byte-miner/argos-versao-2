import { createContext, useState, useContext, useEffect, PropsWithChildren } from 'react';
import api from '../lib/api';
import { User } from '../types';

const STORAGE_KEY = 'AUTH_TOKEN';

const getStoredToken = (): string | null => {
    if (typeof window === 'undefined') {
        return null;
    }

    const localToken = localStorage.getItem(STORAGE_KEY);
    if (localToken) {
        return localToken;
    }

    return sessionStorage.getItem(STORAGE_KEY);
};

interface AuthContextType {
    user: User | null;
    token: string | null;
    login: (email: string, password: string, remember?: boolean) => Promise<void>;
    logout: () => void;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: PropsWithChildren) => {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(getStoredToken());
    const [isLoading, setIsLoading] = useState(true);
    const [attemptedRemember, setAttemptedRemember] = useState(false);

    useEffect(() => {
        if (token) {
            api.defaults.headers.common.Authorization = `Bearer ${token}`;
        } else {
            delete api.defaults.headers.common.Authorization;
        }
    }, [token]);

    useEffect(() => {
        if (!token) {
            if (!attemptedRemember) {
                setAttemptedRemember(true);
                setIsLoading(true);
                api
                    .post('/remember')
                    .then(response => {
                        const { access_token, user: userData } = response.data;
                        sessionStorage.setItem(STORAGE_KEY, access_token);
                        localStorage.removeItem(STORAGE_KEY);
                        setToken(access_token);
                        setUser(userData);
                    })
                    .catch(() => {
                        setIsLoading(false);
                    });
            } else {
                setIsLoading(false);
            }
            return;
        }

        if (user) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        api.get('/user')
            .then(response => setUser(response.data))
            .catch(() => {
                localStorage.removeItem(STORAGE_KEY);
                sessionStorage.removeItem(STORAGE_KEY);
                setToken(null);
                setUser(null);
                setIsLoading(false);
            })
            .finally(() => setIsLoading(false));
    }, [token, user, attemptedRemember]);

    const login = async (email: string, password: string, remember = false) => {
        const response = await api.post('/login', { email, password, remember });
        const { access_token, user: userData } = response.data;

        if (remember) {
            localStorage.setItem(STORAGE_KEY, access_token);
            sessionStorage.removeItem(STORAGE_KEY);
        } else {
            sessionStorage.setItem(STORAGE_KEY, access_token);
            localStorage.removeItem(STORAGE_KEY);
        }

        setToken(access_token);
        setUser(userData);
        setIsLoading(false);
    };

    const logout = async () => {
        try {
            await api.post('/logout');
        } catch (error) {
            console.error('Logout failed:', error);
        } finally {
            localStorage.removeItem(STORAGE_KEY);
            sessionStorage.removeItem(STORAGE_KEY);
            setToken(null);
            setUser(null);
            setAttemptedRemember(false);
            setIsLoading(false);
        }
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
