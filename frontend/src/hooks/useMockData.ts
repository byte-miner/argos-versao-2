import { Case, Contact, FinancialTransaction, Task, AgendaEvent, Atendimento, DocumentTemplate, Notification } from '../types';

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
    { id: '1', title: 'Ligar para cliente, pedir documentos', dueDate: '2025-11-10', relatedCase: 'Planejamento Previdenciário', assignee: 'eu', status: 'Pendente', isPublic: false },
    { id: '2', title: 'Elaborar petição inicial - Caso João da Silva', dueDate: '2025-11-05', relatedCase: 'Revisão de Contrato Bancário', assignee: 'eu', status: 'Atrasada', isPublic: false },
    { id: '3', title: 'Protocolar recurso - Processo Fictício 3', dueDate: '2025-11-12', relatedCase: 'Processo Fictício 3', assignee: 'camila gomes', status: 'Pendente', isPublic: false },
    { id: '4', title: 'Reunião de alinhamento com cliente', dueDate: '2025-10-30', relatedCase: 'Ação Trabalhista', assignee: 'eu', status: 'Concluída', isPublic: false },
];

const mockEvents: AgendaEvent[] = [
    // Week of Nov 3, 2025
    { id: 'e1', title: 'Reunião de alinhamento com cliente', start: '2025-11-03T10:00:00', end: '2025-11-03T11:00:00', type: 'Reunião', relatedCase: 'Ação Trabalhista', assignee: 'eu' },
    { id: 'e2', title: 'Audiência - Caso Maria Oliveira', start: '2025-11-03T14:30:00', end: '2025-11-03T15:30:00', type: 'Audiência', relatedCase: 'Mandado de Segurança Cível', assignee: 'fernando kerber' },
    { id: 'e3', title: 'Prazo final - Petição inicial João da Silva', start: '2025-11-05T09:00:00', end: '2025-11-05T17:00:00', type: 'Prazo', relatedCase: 'Revisão de Contrato Bancário', assignee: 'eu', description: 'O prazo se encerra às 23:59, mas o dia está bloqueado para focar nisso.' },
    { id: 'e4', title: 'Preparar documentação para inventário', start: '2025-11-06T09:00:00', end: '2025-11-06T12:00:00', type: 'Pessoal', description: 'Separar certidões e matrículas.', assignee: 'camila gomes' },
    { id: 'e5', title: 'Reunião com sócios', start: '2025-11-07T17:00:00', end: '2025-11-07T18:00:00', type: 'Reunião', assignee: 'fernando kerber' },
    
    // Week of Nov 10, 2025
    { id: 'e6', title: 'Ligar para cliente, pedir documentos', start: '2025-11-10T11:00:00', end: '2025-11-10T11:30:00', type: 'Pessoal', relatedCase: 'Planejamento Previdenciário', assignee: 'eu' },
    { id: 'e7', title: 'Audiência de conciliação - Processo Fictício 3', start: '2025-11-12T10:00:00', end: '2025-11-12T11:00:00', type: 'Audiência', relatedCase: 'Processo Fictício 3', assignee: 'camila gomes' },
  
    // Rest of the month
    { id: 'e8', title: 'Entrega de parecer - Processo Fictício 5', start: '2025-11-20T18:00:00', end: '2025-11-20T18:00:00', type: 'Prazo', relatedCase: 'Processo Fictício 5', assignee: 'eu' },
    { id: 'e9', title: 'Confraternização do escritório', start: '2025-11-28T19:00:00', end: '2025-11-28T23:00:00', type: 'Pessoal', assignee: 'Todos' },
  
    // Some past events for context
    { id: 'e10', title: 'Reunião com contabilidade', start: '2025-10-27T15:00:00', end: '2025-10-27T16:00:00', type: 'Reunião', assignee: 'fernando kerber'},
    { id: 'e11', title: 'Consulta - Novo cliente', start: '2025-11-04T16:00:00', end: '2025-11-04T17:00:00', type: 'Reunião', assignee: 'eu' },
    { id: 'e12', title: 'Audiência Virtual - Processo Fictício 10', start: '2025-11-18T13:30:00', end: '2025-11-18T14:00:00', type: 'Audiência', relatedCase: 'Processo Fictício 10', assignee: 'camila gomes' },
];

const mockAttendimentos: Atendimento[] = [
    { id: '1', title: 'Planejamento Previdenciário', client: 'Adão Azevedo Da Silva', responsible: 'fernando kerber', status: 'Em andamento', startDate: '2025-10-15', value: 3500, channel: 'Presencial', notes: 'Primeira reunião para revisão de aposentadoria.' },
    { id: '2', title: 'Elaboração de Contrato Social', client: 'A Rosa Ferreira Me', responsible: 'camila gomes', status: 'Concluído', startDate: '2025-09-01', value: 2800, channel: 'Videochamada', notes: 'Documento final assinado pelas partes.' },
    { id: '3', title: 'Parecer sobre adequação à LGPD', client: 'Empresa de Tecnologia Ltda.', responsible: 'fernando kerber', status: 'Em andamento', startDate: '2025-11-01', value: 7000, channel: 'Telefone', notes: 'Aguardando envio de relatórios complementares.' },
    { id: '4', title: 'Consultoria para Acordo Extrajudicial', client: 'Alberto de Souza 3', responsible: 'camila gomes', status: 'Concluído', startDate: '2025-08-20', value: 1500, channel: 'Presencial', notes: 'Acordo conduzido com sucesso.' },
    { id: '5', title: 'Due Diligence Imobiliária', client: 'Investidora Anônima', responsible: 'fernando kerber', status: 'Cancelado', startDate: '2025-10-05', value: 9500, channel: 'WhatsApp', notes: 'Cliente optou por suspender o projeto temporariamente.' },
    { id: '6', title: 'Registro de Marca', client: 'Startup Inovadora S.A.', responsible: 'camila gomes', status: 'Concluído', startDate: '2025-07-10', value: 4500, channel: 'E-mail', notes: 'Protocolo concluído junto ao INPI.' },
    { id: '7', title: 'Assessoria em Licitação', client: 'Construtora Forte Ltda.', responsible: 'fernando kerber', status: 'Em andamento', startDate: '2025-10-22', value: 12000, channel: 'Presencial', notes: 'Preparação de documentos técnicos para licitação.' },
];

const mockDocumentTemplates: DocumentTemplate[] = [
    {
        id: 'doc1',
        title: 'Contrato de Honorários Advocatícios',
        category: 'Contrato',
        description: 'Modelo padrão de contrato de honorários para serviços contenciosos.',
        lastUpdated: '2025-10-28',
    },
    {
        id: 'doc2',
        title: 'Procuração Ad Judicia et Extra',
        category: 'Procuração',
        description: 'Procuração com amplos poderes para representação judicial e extrajudicial.',
        lastUpdated: '2025-09-15',
    },
    {
        id: 'doc3',
        title: 'Notificação Extrajudicial de Cobrança',
        category: 'Notificação',
        description: 'Modelo para notificar devedores sobre débitos pendentes antes de ação judicial.',
        lastUpdated: '2025-11-01',
    },
    {
        id: 'doc4',
        title: 'Declaração de Hipossuficiência',
        category: 'Declaração',
        description: 'Declaração para clientes solicitarem os benefícios da justiça gratuita.',
        lastUpdated: '2025-07-20',
    },
    {
        id: 'doc5',
        title: 'Petição Inicial - Ação de Alimentos',
        category: 'Petição',
        description: 'Estrutura base para petição inicial em ações de alimentos.',
        lastUpdated: '2025-10-05',
    },
    {
        id: 'doc6',
        title: 'Contrato de Confidencialidade (NDA)',
        category: 'Contrato',
        description: 'Acordo de Não Divulgação para proteger informações sensíveis de clientes.',
        lastUpdated: '2025-08-11',
    },
];

const mockNotifications: Notification[] = [
    { id: 'n1', type: 'processo', message: 'Nova movimentação no processo', relatedCase: 'Mandado de Segurança Cível', timestamp: '2025-11-04T10:00:00Z', read: false, actionUrl: '/app/processos/1' },
    { id: 'n2', type: 'tarefa', message: "Sua tarefa 'Elaborar petição inicial' vence amanhã.", relatedCase: 'Revisão de Contrato Bancário', timestamp: '2025-11-04T09:00:00Z', read: false, actionUrl: '/app/tarefas/2' },
    { id: 'n3', type: 'documento', message: "Cliente 'Maria Oliveira' enviou um novo documento.", relatedCase: 'Ação Trabalhista', timestamp: '2025-11-03T15:30:00Z', read: true, actionUrl: '/app/processos/2' },
    { id: 'n4', type: 'agenda', message: "Audiência 'Caso Maria Oliveira' começa em 1 hora.", relatedCase: 'Mandado de Segurança Cível', timestamp: '2025-11-03T13:30:00Z', read: true, actionUrl: '/app/processos/1' },
    { id: 'n5', type: 'tarefa', message: "Prazo final para 'Protocolar recurso' é hoje.", relatedCase: 'Processo Fictício 3', timestamp: '2025-11-02T18:00:00Z', read: true, actionUrl: '/app/tarefas/3' },
];


export function useMockData() {
    return {
        cases: mockCases,
        contacts: mockContacts,
        financials: mockFinancials,
        tasks: mockTasks,
        events: mockEvents,
        attendimentos: mockAttendimentos,
        documentTemplates: mockDocumentTemplates,
        notifications: mockNotifications,
    };
}
