import { Case, Contact, FinancialTransaction, Task } from '../types';

const mockCases: Case[] = [
    { id: '1', title: 'Mandado de Segurança Cível', caseNumber: '5005797-18.2025.4.03.6000', client: 'Alcides Eugenio Da Silva', court: '1ª Vara Federal de Campo Grande', action: 'Procedimento Comum Cível', status: 'Ativo', lastUpdate: '2025-10-14', parties: { author: 'Alcides Eugenio Da Silva', defendant: 'Instituto Nacional Do Seguro Social' }, value: 15000, createdDate: '2025-02-11', distributedDate: '2025-01-10', responsible: 'fernando kerber' },
    { id: '2', title: 'Ação Trabalhista', caseNumber: '0010148-33.2025.5.04.7121', client: 'Maria Oliveira', court: '6ª Vara do Trabalho de Porto Alegre', action: 'Reclamação Trabalhista', status: 'Ativo', lastUpdate: '2025-09-30', parties: { author: 'Maria Oliveira', defendant: 'Empresa XYZ Ltda.' }, value: 45000, createdDate: '2025-03-20', distributedDate: '2025-03-15', responsible: 'fernando kerber' },
    { id: '3', title: 'Inventário e Partilha', caseNumber: '1002345-67.2025.8.26.0100', client: 'Família Souza', court: '2ª Vara da Família e Sucessões', action: 'Inventário', status: 'Arquivado', lastUpdate: '2025-08-15', parties: { author: 'Espólio de José Souza', defendant: '-' }, value: 350000, createdDate: '2024-11-05', distributedDate: '2024-11-01', responsible: 'camila gomes' },
    { id: '4', title: 'Revisão de Contrato Bancário', caseNumber: '5001234-98.2025.4.04.7000', client: 'João da Silva', court: '3ª Vara Federal de Curitiba', action: 'Ação Revisional', status: 'Ativo', lastUpdate: '2025-09-23', parties: { author: 'João da Silva', defendant: 'Banco ABC S.A.' }, value: 25000, createdDate: '2025-04-12', distributedDate: '2025-04-10', responsible: 'fernando kerber' },
    // Fix: Added explicit return type `Case` to the arrow function to ensure type compatibility for the `status` property.
    ...Array.from({ length: 15 }, (_, i): Case => ({ id: `${i + 5}`, title: `Processo Fictício ${i + 1}`, caseNumber: `00000${i}-00.2025.8.00.0000`, client: 'Cliente Aleatório ' + (i + 1), court: 'Vara Aleatória', action: 'Ação Genérica', status: 'Ativo', lastUpdate: `2025-07-${15 + i}`, parties: { author: 'Autor ' + (i + 1), defendant: 'Réu ' + (i + 1) }, value: 10000 + (i * 1000), createdDate: '2025-01-01', distributedDate: '2025-01-01', responsible: 'fernando kerber' }))
];

const mockContacts: Contact[] = [
    { id: '1', name: 'A Rosa Ferreira Me', email: 'Nenhum email', phone: 'Nenhum telefone', type: 'Pessoa Jurídica', tags: ['Cliente'] },
    { id: '2', name: 'Adalberto Dos Santos Maciel', email: 'Nenhum email', phone: 'Nenhum telefone', type: 'Pessoa Física', tags: [] },
    { id: '3', name: 'Adão Azevedo Da Silva', email: 'adao.silva@example.com', phone: '(48) 99988-7766', type: 'Pessoa Física', tags: ['Cliente', 'Importante'] },
    { id: '4', name: 'Adair Eloi Rodrigues Da Silva', email: 'Nenhum email', phone: 'Nenhum telefone', type: 'Pessoa Física', tags: [] },
    // Fix: Added explicit return type `Contact` to the arrow function to ensure type compatibility for the `type` property.
    ...Array.from({ length: 20 }, (_, i): Contact => ({ id: `${i + 5}`, name: `Alberto de Souza ${i}`, email: `alberto.souza${i}@example.com`, phone: '(11) 98765-4321', type: 'Pessoa Física', tags: i % 3 === 0 ? ['Fornecedor'] : ['Contato'] }))
];

const mockFinancials: FinancialTransaction[] = [
    { id: '1', date: '2025-11-03', type: 'Receita', description: 'Honorários - Caso Maria Oliveira', category: 'Honorários', value: 1950, status: 'Pago' },
    { id: '2', date: '2025-11-02', type: 'Despesa', description: 'Pagamento de custas processuais', category: 'Custas', value: -350, status: 'Pago' },
    { id: '3', date: '2025-11-10', type: 'Receita', description: 'Consulta inicial - João da Silva', category: 'Consulta', value: 500, status: 'Pendente' },
    { id: '4', date: '2025-11-15', type: 'Despesa', description: 'Aluguel do escritório', category: 'Despesas Fixas', value: -4500, status: 'Pendente' },
    { id: '5', date: '2025-10-25', type: 'Receita', description: 'Honorários de êxito - Família Souza', category: 'Honorários', value: 15000, status: 'Pago' },
    { id: '6', date: '2025-10-28', type: 'Despesa', description: 'Material de escritório', category: 'Despesas Variáveis', value: -275.50, status: 'Pago' },
];

const mockTasks: Task[] = [
    { id: '1', title: 'Ligar para cliente, pedir documentos', dueDate: '2025-11-10', relatedCase: 'Planejamento Previdenciário', assignee: 'eu', status: 'Pendente' },
    { id: '2', title: 'Elaborar petição inicial - Caso João da Silva', dueDate: '2025-11-05', relatedCase: 'Revisão de Contrato Bancário', assignee: 'eu', status: 'Atrasada' },
    { id: '3', title: 'Protocolar recurso - Processo Fictício 3', dueDate: '2025-11-12', relatedCase: 'Processo Fictício 3', assignee: 'camila gomes', status: 'Pendente' },
    { id: '4', title: 'Reunião de alinhamento com cliente', dueDate: '2025-10-30', relatedCase: 'Ação Trabalhista', assignee: 'eu', status: 'Concluída' },
];


export function useMockData() {
    return {
        cases: mockCases,
        contacts: mockContacts,
        financials: mockFinancials,
        tasks: mockTasks,
    };
}