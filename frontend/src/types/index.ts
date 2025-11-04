
export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Case {
  id: string;
  title: string;
  caseNumber: string;
  client: string;
  court: string;
  action: string;
  status: 'Ativo' | 'Arquivado' | 'Suspenso';
  lastUpdate: string;
  parties: {
    author: string;
    defendant: string;
  };
  value: number;
  createdDate: string;
  distributedDate: string;
  responsible: string;
}

export interface Contact {
  id: string;
  name: string;
  type: 'Pessoa Física' | 'Pessoa Jurídica';
  cpf?: string | null;
  email: string;
  phone: string;
  address?: string | null;
  civilStatus?: string | null;
  profession?: string | null;
  responsible?: string | null;
  tags: string[];
  notes?: ContactNote[];
}

export interface ContactNote {
  id: string;
  content: string;
  createdAt: string | null;
  author?: string;
}

export interface FinancialTransaction {
  id: string;
  date: string;
  type: 'Receita' | 'Despesa';
  description: string;
  category: string;
  value: number;
  status: 'Pago' | 'Pendente' | 'Atrasado';
}

export interface Task {
  id: string;
  title: string;
  dueDate: string;
  relatedCase: string;
  assignee: string;
  status: 'Pendente' | 'Concluída' | 'Atrasada';
}

export interface AgendaEvent {
  id: string;
  title: string;
  start: string; // ISO String
  end: string;   // ISO String
  type: 'Reunião' | 'Audiência' | 'Prazo' | 'Pessoal';
  relatedCase?: string;
  description?: string;
  assignee: string;
}

export interface Atendimento {
  id: string;
  title: string;
  client: string;
  responsible: string;
  status: 'Em andamento' | 'Concluído' | 'Cancelado';
  startDate: string;
  value: number;
}

export interface DocumentTemplate {
  id: string;
  title: string;
  category: 'Contrato' | 'Procuração' | 'Notificação' | 'Petição' | 'Declaração';
  description: string;
  lastUpdated: string;
}

export interface Notification {
  id: string;
  type: 'processo' | 'tarefa' | 'documento' | 'agenda';
  message: string;
  timestamp: string; // ISO String
  read: boolean;
  relatedCase?: string;
}
