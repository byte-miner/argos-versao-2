import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ContentWrapper from '../components/layout/ContentWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Skeleton } from '../components/ui/Skeleton';
import api from '../lib/api';
import { User } from '../types';
import { useAuth } from '../hooks/useAuth';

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

type TenantRecord = {
    id: string;
    name: string;
    slug: string;
    createdAt?: string | null;
    updatedAt?: string | null;
};

type TenantFormState = {
    name: string;
    slug: string;
};

const DEFAULT_TENANT_FORM: TenantFormState = {
    name: '',
    slug: '',
};

const Settings: React.FC = () => {
    const { user, isLoading: authLoading } = useAuth();
    const isAdminUser = user?.role === 'administrador';
    const currentTenantId = user?.tenant?.id ?? null;
    const navigate = useNavigate();

    const [users, setUsers] = useState<ApiUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [form, setForm] = useState<UserFormState>(DEFAULT_FORM);
    const [editingUserId, setEditingUserId] = useState<number | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [tenants, setTenants] = useState<TenantRecord[]>([]);
    const [tenantsLoading, setTenantsLoading] = useState(false);
    const [tenantError, setTenantError] = useState<string | null>(null);
    const [tenantFormError, setTenantFormError] = useState<string | null>(null);
    const [tenantForm, setTenantForm] = useState<TenantFormState>(DEFAULT_TENANT_FORM);
    const [tenantSubmitting, setTenantSubmitting] = useState(false);
    const [editingTenantId, setEditingTenantId] = useState<string | null>(null);
    const [tenantSlugDirty, setTenantSlugDirty] = useState(false);

    const isEditing = useMemo(() => editingUserId !== null, [editingUserId]);
    const isTenantEditing = useMemo(() => editingTenantId !== null, [editingTenantId]);

    const slugify = (value: string) =>
        value
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');

    const sortTenants = (items: TenantRecord[]) => [...items].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

    const normalizeTenant = (tenant: any): TenantRecord => ({
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
        createdAt: tenant.created_at ?? tenant.createdAt ?? null,
        updatedAt: tenant.updated_at ?? tenant.updatedAt ?? null,
    });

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
        if (authLoading) {
            return;
        }

        if (!isAdminUser) {
            setUsers([]);
            setLoading(false);
            return;
        }

        loadUsers();
    }, [isAdminUser, authLoading]);

    const loadTenants = async () => {
        if (!isAdminUser) {
            return;
        }

        setTenantsLoading(true);
        try {
            const response = await api.get<TenantRecord[]>('/tenants');
            const normalized = sortTenants(response.data.map(normalizeTenant));
            setTenants(normalized);
            setTenantError(null);
        } catch (err) {
            console.error('Failed to load tenants', err);
            setTenantError('Não foi possível carregar os tenants.');
        } finally {
            setTenantsLoading(false);
        }
    };

    useEffect(() => {
        if (authLoading) {
            return;
        }

        if (!isAdminUser) {
            setTenants([]);
            setTenantError(null);
            setTenantForm(DEFAULT_TENANT_FORM);
            setTenantFormError(null);
            setEditingTenantId(null);
            setTenantSubmitting(false);
            setTenantSlugDirty(false);
            return;
        }

        loadTenants();
    }, [isAdminUser, authLoading]);

    const resetForm = () => {
        setForm(DEFAULT_FORM);
        setFormError(null);
        setEditingUserId(null);
    };

    const resetTenantForm = () => {
        setTenantForm(DEFAULT_TENANT_FORM);
        setTenantFormError(null);
        setEditingTenantId(null);
        setTenantSlugDirty(false);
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

    const handleTenantEdit = (tenant: TenantRecord) => {
        setEditingTenantId(tenant.id);
        setTenantForm({
            name: tenant.name,
            slug: tenant.slug,
        });
        setTenantFormError(null);
        setTenantSlugDirty(true);
    };

    const handleTenantDelete = async (tenant: TenantRecord) => {
        if (tenant.id === currentTenantId) {
            setTenantError('Não é possível remover o tenant associado ao usuário atual.');
            return;
        }

        if (!window.confirm(`Deseja realmente excluir o tenant "${tenant.name}"? Esta ação não pode ser desfeita.`)) {
            return;
        }

        try {
            await api.delete(`/tenants/${tenant.id}`);
            setTenants(prev => prev.filter(item => item.id !== tenant.id));
            if (editingTenantId === tenant.id) {
                resetTenantForm();
            }
            setTenantError(null);
        } catch (err: any) {
            console.error('Failed to delete tenant', err);
            const message = err?.response?.data?.message ?? 'Não foi possível remover o tenant.';
            setTenantError(message);
        }
    };

    const handleTenantChange = (field: keyof TenantFormState) => (event: React.ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value;

        setTenantForm(prev => {
            const updated = { ...prev };

            if (field === 'name') {
                updated.name = value;
                if (!tenantSlugDirty) {
                    updated.slug = slugify(value);
                }
            } else if (field === 'slug') {
                setTenantSlugDirty(true);
                updated.slug = slugify(value);
            }

            return updated;
        });

        setTenantFormError(null);
    };

    const handleTenantSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const trimmedName = tenantForm.name.trim();
        const normalizedSlug = slugify(tenantForm.slug.trim());

        if (!trimmedName) {
            setTenantFormError('Informe o nome do tenant.');
            return;
        }

        if (!normalizedSlug) {
            setTenantFormError('Informe o slug do tenant.');
            return;
        }

        setTenantSubmitting(true);
        setTenantFormError(null);

        try {
            const payload = { name: trimmedName, slug: normalizedSlug };

            if (isTenantEditing && editingTenantId !== null) {
                const response = await api.put<TenantRecord>(`/tenants/${editingTenantId}`, payload);
                const updatedTenant = normalizeTenant(response.data);
                setTenants(prev => sortTenants(prev.map(item => (item.id === editingTenantId ? updatedTenant : item))));
            } else {
                const response = await api.post<TenantRecord>('/tenants', payload);
                const createdTenant = normalizeTenant(response.data);
                setTenants(prev => sortTenants([createdTenant, ...prev]));
            }

            resetTenantForm();
            setTenantError(null);
        } catch (err: any) {
            console.error('Failed to save tenant', err);
            const message = err?.response?.data?.message ?? 'Não foi possível salvar o tenant.';
            setTenantFormError(message);
        } finally {
            setTenantSubmitting(false);
        }
    };

    if (authLoading) {
        return (
            <ContentWrapper>
                <div className="p-6 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Carregando...</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <Skeleton className="h-6 w-48" />
                            <Skeleton className="h-20 w-full" />
                        </CardContent>
                    </Card>
                </div>
            </ContentWrapper>
        );
    }

    if (!isAdminUser) {
        return (
            <ContentWrapper>
                <div className="p-6 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Acesso restrito</CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm text-gray-600 dark:text-gray-300">
                            <p>Somente administradores podem acessar as configurações do sistema.</p>
                        </CardContent>
                    </Card>
                </div>
            </ContentWrapper>
        );
    }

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
                        <p>Somente administradores podem acessar esta página para gerenciar usuários, perfis de acesso e tenants.</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle>Auditoria</CardTitle>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                Consulte o log completo de acessos, visualizações, criações e alterações executadas por cada usuário.
                            </p>
                        </div>
                        <Button type="button" variant="secondary" onClick={() => navigate('/app/auditoria')}>
                            Abrir auditoria
                        </Button>
                    </CardHeader>
                    <CardContent className="text-sm text-gray-600 dark:text-gray-300">
                        Use a auditoria para acompanhar quem fez cada ação, com filtros por usuário, recurso, tipo de evento e intervalo de datas.
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Tenants</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {tenantError && (
                            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200">
                                {tenantError}
                            </div>
                        )}

                        <div className="grid gap-6 lg:grid-cols-2">
                            <form className="space-y-4" onSubmit={handleTenantSubmit}>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome</label>
                                    <input
                                        type="text"
                                        value={tenantForm.name}
                                        onChange={handleTenantChange('name')}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                        placeholder="Nome do tenant"
                                    />
                                </div>
                                <div>
                                    <div className="flex items-center justify-between">
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Slug</label>
                                        <span className="text-xs text-gray-400 dark:text-gray-500">usado nos links e menções</span>
                                    </div>
                                    <input
                                        type="text"
                                        value={tenantForm.slug}
                                        onChange={handleTenantChange('slug')}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                        placeholder="ex: argos-demo"
                                    />
                                </div>

                                {tenantFormError && <p className="text-sm text-red-500">{tenantFormError}</p>}

                                <div className="flex items-center gap-2">
                                    <Button type="submit" disabled={tenantSubmitting}>
                                        {tenantSubmitting ? 'Salvando...' : isTenantEditing ? 'Salvar alterações' : 'Criar tenant'}
                                    </Button>
                                    {isTenantEditing && (
                                        <Button type="button" variant="ghost" onClick={resetTenantForm}>
                                            Cancelar edição
                                        </Button>
                                    )}
                                </div>
                            </form>

                            <div>
                                {tenantsLoading ? (
                                    <div className="space-y-2">
                                        {Array.from({ length: 4 }).map((_, index) => (
                                            <Skeleton key={index} className="h-10 w-full" />
                                        ))}
                                    </div>
                                ) : tenants.length === 0 ? (
                                    <div className="border border-dashed border-gray-300 dark:border-gray-700 rounded-md p-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                        Nenhum tenant cadastrado até o momento.
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-md">
                                        <table className="w-full text-sm text-left">
                                            <thead className="text-xs uppercase text-gray-500 dark:text-gray-400 bg-light-gray dark:bg-gray-800">
                                                <tr>
                                                    <th className="px-4 py-3">Nome</th>
                                                    <th className="px-4 py-3">Slug</th>
                                                    <th className="px-4 py-3">Criado em</th>
                                                    <th className="px-4 py-3 text-right">Ações</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {tenants.map(tenant => (
                                                    <tr key={tenant.id} className="border-t border-gray-200 dark:border-gray-800">
                                                        <td className="px-4 py-3 text-gray-800 dark:text-gray-200">{tenant.name}</td>
                                                        <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{tenant.slug}</td>
                                                        <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                                                            {tenant.createdAt ? new Date(tenant.createdAt).toLocaleDateString('pt-BR') : '—'}
                                                        </td>
                                                        <td className="px-4 py-3 text-right space-x-2">
                                                            <Button variant="ghost" size="sm" onClick={() => handleTenantEdit(tenant)}>
                                                                <Icons.Edit className="w-4 h-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-red-500 hover:text-red-700 disabled:opacity-50"
                                                                onClick={() => handleTenantDelete(tenant)}
                                                                disabled={tenant.id === currentTenantId}
                                                            >
                                                                <Icons.Trash className="w-4 h-4" />
                                                            </Button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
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
