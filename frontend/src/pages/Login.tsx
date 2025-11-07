
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { useAuth } from '../hooks/useAuth';

const Login: React.FC = () => {
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [email, setEmail] = useState('fernando.kerber@example.com');
    const [password, setPassword] = useState('senha123');
    const [error, setError] = useState('');
    const [rememberMe, setRememberMe] = useState<boolean>(true);
    const [loading, setLoading] = useState(false);
    
    const navigate = useNavigate();
    const { login } = useAuth();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await login(email, password, rememberMe);
            navigate('/app');
        } catch (err) {
            setError('Falha ao autenticar. Verifique suas credenciais.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const togglePasswordVisibility = () => {
        setPasswordVisible(!passwordVisible);
    };

    return (
        <div className="min-h-screen bg-light-gray dark:bg-gray-900 flex items-center justify-center p-4">
            <div className="w-full max-w-5xl mx-auto bg-white dark:bg-gray-800 rounded-xl shadow-2xl flex flex-col md:flex-row overflow-hidden">
                {/* Left Panel */}
                <div className="w-full md:w-1/2 bg-gradient-to-br from-gray-700 to-gray-900 p-8 md:p-12 text-white flex flex-col justify-center items-center text-center relative overflow-hidden">
                    <div className="absolute -top-16 -left-16 w-48 h-48 bg-gray-600 rounded-full opacity-20"></div>
                    <div className="absolute -bottom-24 -right-10 w-64 h-64 bg-gray-600 rounded-full opacity-20"></div>
                    <div className="z-10">
                        <h1 className="text-4xl md:text-5xl font-bold tracking-wider mb-2">argos</h1>
                        <p className="text-sm font-light text-gray-300 mb-4">Gestão. Performance. Excelência.</p>
                        <p className="text-base md:text-lg font-light mb-2">O essencial para o seu escritório funcionar melhor.</p>
                        <p className="text-gray-400 text-sm">
                            Fluxos intuitivos pensados para a operação jurídica: conectando prazos, tarefas, audiências, clientes e finanças.
                        </p>
                    </div>
                </div>

                {/* Right Panel */}
                <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center">
                    <div className="w-full max-w-sm mx-auto">
                        <h2 className="text-2xl md:text-3xl font-light text-gray-800 dark:text-gray-100 mb-2">Bem-vindo de volta</h2>
                        <p className="text-gray-500 dark:text-gray-400 mb-8">Acesse sua conta para gerenciar seu escritório.</p>
                        
                        <form className="space-y-4" onSubmit={handleLogin}>
                            <div>
                                <label htmlFor="email-address" className="text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                                <input
                                    id="email-address"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    className="mt-1 appearance-none relative block w-full px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-gray-100 rounded-md focus:outline-none focus:ring-brand-blue focus:border-brand-blue sm:text-sm"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>

                            <div className="relative">
                                <label htmlFor="password" className="text-sm font-medium text-gray-700 dark:text-gray-300">Senha</label>
                                <input
                                    id="password"
                                    name="password"
                                    type={passwordVisible ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    required
                                    className="mt-1 appearance-none relative block w-full px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-gray-100 rounded-md focus:outline-none focus:ring-brand-blue focus:border-brand-blue sm:text-sm"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                                <button
                                    type="button"
                                    className="absolute inset-y-0 right-0 top-6 pr-3 flex items-center text-sm leading-5"
                                    onClick={togglePasswordVisibility}
                                >
                                    {passwordVisible ? (
                                        <Icons.EyeOff className="h-5 w-5 text-gray-500 dark:text-gray-400" />
                                    ) : (
                                        <Icons.Eye className="h-5 w-5 text-gray-500 dark:text-gray-400" />
                                    )}
                                </button>
                            </div>

                            {error && <p className="text-sm text-red-500">{error}</p>}

                            <div className="flex items-center justify-between">
                                <div className="flex items-center">
                                    <input
                                        id="remember-me"
                                        name="remember-me"
                                        type="checkbox"
                                        checked={rememberMe}
                                        onChange={(e) => setRememberMe(e.target.checked)}
                                        className="h-4 w-4 text-brand-blue focus:ring-brand-blue border-gray-300 dark:border-gray-600 rounded"
                                    />
                                    <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                                        Lembrar de mim
                                    </label>
                                </div>
                                <div className="text-sm">
                                    <a href="#" className="font-medium text-brand-blue hover:text-brand-blue/90">
                                        Esqueceu sua senha?
                                    </a>
                                </div>
                            </div>

                            <div>
                                <Button type="submit" variant="primary" className="w-full py-3 text-base" disabled={loading}>
                                    {loading ? 'Entrando...' : 'ENTRAR'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
