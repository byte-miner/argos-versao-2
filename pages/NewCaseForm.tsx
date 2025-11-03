import React from 'react';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { useNavigate } from 'react-router-dom';

const FormRow: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <div className={`flex flex-col md:flex-row gap-4 ${className}`}>{children}</div>
);

const FormField: React.FC<{ label: string; required?: boolean; children: React.ReactNode; className?: string }> = ({ label, required, children, className }) => (
    <div className={`flex flex-col w-full ${className}`}>
        <label className="text-sm font-medium text-gray-700 mb-1">
            {label} {required && <span className="text-red-500">*</span>}
        </label>
        {children}
    </div>
);

const SearchInput: React.FC<{ placeholder: string }> = ({ placeholder }) => (
    <div className="relative w-full">
        <Icons.Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" placeholder={placeholder} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue" />
    </div>
);

const NewCaseForm: React.FC = () => {
    const navigate = useNavigate();
    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 max-w-4xl mx-auto">
            <h2 className="text-2xl font-light text-gray-800 mb-6">Adicionar caso</h2>
            
            <div className="space-y-6">
                <FormRow>
                    <FormField label="Pasta" className="flex-1">
                        <SearchInput placeholder="Digite o nome ou número da pasta"/>
                    </FormField>
                </FormRow>
                
                <FormRow>
                    <FormField label="Clientes" required className="flex-1">
                        <SearchInput placeholder="Digite o nome do cliente"/>
                        <a href="#" className="text-sm text-brand-blue mt-1">Adicionar cliente</a>
                    </FormField>
                </FormRow>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Outros envolvidos</label>
                    <FormRow>
                        <div className="flex-1"><SearchInput placeholder="Digite o nome do envolvido"/></div>
                        <div className="relative w-48">
                            <select className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm appearance-none pr-8">
                                <option>Qualificação</option>
                            </select>
                            <Icons.ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                        </div>
                        <Button variant="ghost" className="p-2 text-gray-500 hover:text-red-500"><Icons.Trash className="w-5 h-5"/></Button>
                    </FormRow>
                    <a href="#" className="text-sm text-brand-blue">Adicionar envolvido</a>
                </div>

                <FormRow>
                    <FormField label="Título" required className="flex-1">
                         <SearchInput placeholder="Digite o título do caso"/>
                    </FormField>
                </FormRow>

                <FormRow>
                     <FormField label="Etiqueta" className="flex-1">
                        <input type="text" placeholder="Digite a descrição do caso" className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue" />
                    </FormField>
                </FormRow>
                
                <FormRow>
                    <FormField label="Descrição" className="flex-1">
                        <textarea rows={4} placeholder="Digite a descrição do caso" className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"></textarea>
                    </FormField>
                </FormRow>
                
                <FormRow>
                    <FormField label="Observações" className="flex-1">
                        <textarea rows={4} placeholder="Digite observações" className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"></textarea>
                    </FormField>
                </FormRow>
                
                <FormRow>
                    <FormField label="Responsável" required className="flex-1">
                        <div className="relative">
                            <SearchInput placeholder="fernando kerber" />
                        </div>
                    </FormField>
                </FormRow>
                
                <FormField label="Acesso">
                    <div className="flex items-center space-x-6 mt-1">
                        <label className="flex items-center text-sm">
                            <input type="radio" name="access" className="mr-2" defaultChecked />
                            Público
                        </label>
                        <label className="flex items-center text-sm">
                            <input type="radio" name="access" className="mr-2" />
                            Privado
                        </label>
                        <label className="flex items-center text-sm">
                            <input type="radio" name="access" className="mr-2" />
                            Envolvidos
                        </label>
                    </div>
                </FormField>
            </div>
            
            <div className="flex justify-end items-center mt-8 pt-4 border-t">
                <Button variant="ghost" onClick={() => navigate(-1)}>Cancelar</Button>
                <Button variant="primary" className="px-6 py-2 ml-2">SALVAR</Button>
            </div>
        </div>
    );
};

export default NewCaseForm;