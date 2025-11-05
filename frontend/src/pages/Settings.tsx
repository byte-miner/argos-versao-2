import React, { useEffect, useMemo, useState } from 'react';
import ContentWrapper from '../components/layout/ContentWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Skeleton } from '../components/ui/Skeleton';
import api from '../lib/api';
import { User } from '../types';

type RoleOption = {
    label: string;
    value: User['role'];
};

type UserFormState = {
    name: string;
    email: string;
    password: string;
    role: User['role'];
    showPassword: boolean;
};

const ROLE_OPTIONS: RoleOption[] = [
    { label: 'Administrador', value: 'administrador' },
    { label: 'Advogado', value: 'advogado' },
    { label: 'Estagiário', value: 'estagiario' },
];

const DEFAULT_FORM: UserFormState = {
    name: '',
    email: '',
    password: '',
    role: 'advogado',
    showPassword: false,
};

type ApiUser = {
    id: number;
    name: string;
    email: string;
    role: User['role'];
    createdAt?: string | null;
};

const Settings: React.FC = () => {
    const [users, setUsers] = useState<ApiUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [form, setForm] = useState<UserFormState>(DEFAULT_FORM);
    const [editingUserId, setEditingUserId] = useState<number | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const isEditing = useMemo(() => editingUserId !== null, [editingUserId]);

    const loadUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get<ApiUser[]>('/users');
            setUsers(response.data);
            setError(null);
        } catch (err) {
            console.error('Failed to load users', err);
            setError('Não foi possível carregar os usuários.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadUsers();
    }, []);

    const resetForm = () => {
        setForm(DEFAULT_FORM);
        setFormError(null);
        setEditingUserId(null);
    };

    const handleEdit = (user: ApiUser) => {
        setEditingUserId(user.id);
        setForm({
            name: user.name,
            email: user.email,
            role: user.role,
            password: '',
            showPassword: false,
        });
        setFormError(null);
    };

    const handleDelete = async (user: ApiUser) => {
        if (!window.confirm(`Deseja realmente excluir o usuário "${user.name}"?`)) {
            return;
        }

        try {
            await api.delete(`/users/${user.id}`);
            setUsers(prev => prev.filter(item => item.id !== user.id));
        } catch (err: any) {
            console.error('Failed to delete user', err);
            const message = err?.response?.data?.message ?? 'Não foi possível remover o usuário.';
            setError(message);
        }
    };

    const handleChange = (field: keyof UserFormState) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const value = field === 'showPassword' ? (event.target as HTMLInputElement).checked : event.target.value;
        setForm(prev => ({ ...prev, [field]: value as any }));
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!form.name.trim()) {
            setFormError('Informe o nome do usuário.');
            return;
        }

        if (!form.email.trim()) {
            setFormError('Informe o e-mail do usuário.');
            return;
        }

        if (!isEditing && form.password.length < 6) {
            setFormError('Defina uma senha com pelo menos 6 caracteres.');
            return;
        }

        setSubmitting(true);
        setFormError(null);

        try {
            if (isEditing && editingUserId !== null) {
                const payload: Record<string, unknown> = {
                    name: form.name.trim(),
                    email: form.email.trim(),
                    role: form.role,
                };

                if (form.password) {
                    payload.password = form.password;
                }

                const response = await api.put<ApiUser>(`/users/${editingUserId}`, payload);
                setUsers(prev => prev.map(item => (item.id === editingUserId ? response.data : item)));
            } else {
                const response = await api.post<ApiUser>('/users', {
                    name: form.name.trim(),
                    email: form.email.trim(),
                    password: form.password,
                    role: form.role,
                });
                setUsers(prev => [response.data, ...prev]);
            }

            resetForm();
        } catch (err: any) {
            console.error('Failed to save user', err);
            const message = err?.response?.data?.message ?? 'Não foi possível salvar os dados do usuário.';
            setFormError(message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <ContentWrapper>
            <div className="p-6 space-y-6">
                {error && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200">
                        {error}
                    </div>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Configurações do sistema</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-gray-600 dark:text-gray-300">
                        <p>Somente administradores podem acessar esta página para gerenciar usuários e perfis de acesso.</p>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                    <Card className="xl:col-span-1">
                        <CardHeader>
                            <CardTitle>{isEditing ? 'Editar usuário' : 'Novo usuário'}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form className="space-y-4" onSubmit={handleSubmit}>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome</label>
                                    <input
                                        type="text"
                                        value={form.name}
                                        onChange={handleChange('name')}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">E-mail</label>
                                    <input
                                        type="email"
                                        value={form.email}
                                        onChange={handleChange('email')}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                    />
                                </div>
                                <div>
                                    <div className="flex items-center justify-between">
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Senha {isEditing && <span className="text-xs text-gray-400">(deixe em branco para manter)</span>}
                                        </label>
                                        <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                            <input
                                                type="checkbox"
                                                checked={form.showPassword}
                                                onChange={handleChange('showPassword')}
                                            />
                                            Exibir senha
                                        </label>
                                    </div>
                                    <input
                                        type={form.showPassword ? 'text' : 'password'}
                                        value={form.password}
                                        onChange={handleChange('password')}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                        placeholder={isEditing ? '••••••' : 'Defina uma senha temporária'}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Perfil</label>
                                    <select
                                        value={form.role}
                                        onChange={handleChange('role')}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                    >
                                        {ROLE_OPTIONS.map(option => (
                                            <option key={option.value} value={option.value}>{option.label}</option>
                                        ))}
                                    </select>
                                </div>

                                {formError && <p className="text-sm text-red-500">{formError}</p>}

                                <div className="flex items-center gap-2">
                                    <Button type="submit" disabled={submitting}>
                                        {submitting ? 'Salvando...' : isEditing ? 'Salvar alterações' : 'Criar usuário'}
                                    </Button>
                                    {isEditing && (
                                        <Button type="button" variant="ghost" onClick={resetForm}>
                                            Cancelar edição
                                        </Button>
                                    )}
                                </div>
                            </form>
                        </CardContent>
                    </Card>

                    <Card className="xl:col-span-2">
                        <CardHeader>
                            <CardTitle>Usuários cadastrados</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            {loading ? (
                                <div className="space-y-2 p-4">
                                    {Array.from({ length: 5 }).map((_, index) => (
                                        <Skeleton key={index} className="h-12 w-full" />
                                    ))}
                                </div>
                            ) : users.length === 0 ? (
                                <div className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                    Nenhum usuário cadastrado até o momento.
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="text-xs uppercase text-gray-500 dark:text-gray-400 bg-light-gray dark:bg-gray-800">
                                            <tr>
                                                <th className="px-4 py-3">Nome</th>
                                                <th className="px-4 py-3">E-mail</th>
                                                <th className="px-4 py-3">Perfil</th>
                                                <th className="px-4 py-3">Criado em</th>
                                                <th className="px-4 py-3 text-right">Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {users.map(user => (
                                                <tr key={user.id} className="border-b border-gray-100 dark:border-gray-800">
                                                    <td className="px-4 py-3 text-gray-800 dark:text-gray-200">{user.name}</td>
                                                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{user.email}</td>
                                                    <td className="px-4 py-3">
                                                        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                            {ROLE_OPTIONS.find(option => option.value === user.role)?.label ?? user.role}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                                                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString('pt-BR') : '—'}
                                                    </td>
                                                    <td className="px-4 py-3 text-right space-x-2">
                                                        <Button variant="ghost" size="sm" onClick={() => handleEdit(user)}>
                                                            <Icons.Edit className="w-4 h-4" />
                                                        </Button>
                                                        <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700" onClick={() => handleDelete(user)}>
                                                            <Icons.Trash className="w-4 h-4" />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </ContentWrapper>
    );
};

export default Settings;
