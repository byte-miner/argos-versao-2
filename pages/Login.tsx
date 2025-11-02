import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';

const Login: React.FC = () => {
    const navigate = useNavigate();
    const [passwordVisible, setPasswordVisible] = useState(false);

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        navigate('/app');
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-light-gray p-4">
            <div className="w-full max-w-4xl mx-auto bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col lg:flex-row">
                {/* Left Panel */}
                <div className="w-full lg:w-1/2 p-8 md:p-12 flex flex-col justify-center items-center text-white bg-indigo-500 relative">
                    <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-brand-blue to-indigo-600 opacity-90"></div>
                     <div className="absolute -top-12 -right-12 w-40 h-40 bg-white/10 rounded-full filter blur-xl"></div>
                    <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-white/10 rounded-full filter blur-xl"></div>
                    <div className="relative z-10 text-center">
                        <h1 className="text-4xl font-bold mb-3 tracking-wider">argos</h1>
                        <p className="text-indigo-200 mb-2">O essencial para o seu escritório funcionar melhor.</p>
                        <p className="text-sm text-indigo-200/80 max-w-sm">
                            Fluxos intuitivos pensados para a operação jurídica: conectando prazos, tarefas, audiências, clientes e finanças.
                        </p>
                    </div>
                </div>

                {/* Right Panel */}
                <div className="w-full lg:w-1/2 p-8 md:p-12 flex flex-col justify-center">
                    <div className="w-full max-w-sm mx-auto">
                        <h2 className="text-2xl font-light text-gray-800 mb-1">Bem-vindo de volta</h2>
                        <p className="text-sm text-gray-500 mb-6">Acesse sua conta para gerenciar seu escritório.</p>
                        
                        <form onSubmit={handleLogin} className="space-y-5">
                            <div>
                                <label className="text-sm font-medium text-gray-700">Email</label>
                                <input
                                    type="email"
                                    required
                                    defaultValue="fernando.kerber@example.com"
                                    className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700">Senha</label>
                                <div className="relative mt-1">
                                    <input
                                        type={passwordVisible ? 'text' : 'password'}
                                        required
                                        defaultValue="senha123"
                                        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
                                    />
                                    <button type="button" onClick={() => setPasswordVisible(!passwordVisible)} className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-400">
                                        {passwordVisible ? <Icons.EyeOff className="w-4 h-4" /> : <Icons.Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                            <div className="flex items-center justify-between">
                                <label className="flex items-center text-sm text-gray-600">
                                    <input type="checkbox" className="h-4 w-4 text-brand-blue border-gray-300 rounded focus:ring-brand-blue" />
                                    <span className="ml-2">Lembrar de mim</span>
                                </label>
                                <a href="#" className="text-sm text-brand-blue hover:underline">Esqueceu sua senha?</a>
                            </div>
                            <div>
                                <Button type="submit" className="w-full py-2.5">
                                    ENTRAR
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
