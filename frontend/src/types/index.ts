
export interface User {
  id: number;
  name: string;
  email: string;
  role: 'administrador' | 'advogado' | 'estagiario';
  mentionAlias?: string;
  tenant?: {
    id: string;
    name: string;
    slug: string;
  };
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
  responsibleUserId?: number | null;
  contactId?: string | null;
  description?: string | null;
  internalNotes?: string | null;
  contact?: {
    id: string;
    name: string;
    email?: string | null;
    phone?: string | null;
  } | null;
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
  responsibleUserId?: number | null;
  tags: string[];
  notes?: ContactNote[];
  attendimentos?: Atendimento[];
  tasks?: Task[];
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
  caseId?: string | null;
  contactId?: string | null;
  atendimentoId?: string | null;
  title: string;
  dueDate: string | null;
  relatedCase: string | null;
  assigneeId?: number | null;
  assignee: string;
  status: 'Pendente' | 'Concluída' | 'Atrasada';
  notes?: string | null;
  isPublic: boolean;
  case?: {
    id: string;
    title: string;
    caseNumber: string;
    client: string;
    status: Case['status'];
  } | null;
  contact?: {
    id: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    type: Contact['type'];
  } | null;
  atendimento?: {
    id: string;
    title: string;
    client: string;
    status: Atendimento['status'];
    responsible: string;
  } | null;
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
  contactId?: string | null;
  contact?: {
    id: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    type: Contact['type'];
  } | null;
  channel: 'Presencial' | 'Telefone' | 'WhatsApp' | 'E-mail' | 'Videochamada' | 'Outro';
  responsible: string;
  responsibleUserId?: number | null;
  status: 'Em andamento' | 'Concluído' | 'Cancelado';
  startDate: string;
  value: number;
  notes?: string | null;
  tasks?: Array<{
    id: string;
    title: string;
    status: Task['status'];
    dueDate: string | null;
    assignee?: string;
    assigneeId?: number | null;
    isPublic?: boolean;
  }>;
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
  type: 'processo' | 'tarefa' | 'documento' | 'agenda' | 'contato' | 'atendimento';
  message: string;
  timestamp: string; // ISO String
  read: boolean;
  relatedCase?: string;
  actionUrl?: string | null;
}

export type UiSlot = 'header' | 'footer' | 'modal';

export type UiCampaignContentType = 'html' | 'markdown' | 'layout';

export type UiCampaignCapping = 'always' | 'once' | 'once_per_day';

export interface UiCampaignMetrics {
  impressions: number;
  clicks: number;
}

export interface UiCampaign {
  id: string;
  name: string;
  slot: UiSlot;
  contentType: UiCampaignContentType;
  content?: string | null;
  layoutKey?: string | null;
  layoutData?: Record<string, any> | null;
  capping: UiCampaignCapping;
  isActive: boolean;
  priority: number;
  startsAt?: string | null;
  endsAt?: string | null;
  targetRoles?: string[];
  targetTenants?: string[];
  metrics?: UiCampaignMetrics;
}

export interface UiContentResponse {
  version: number;
  slots: Record<UiSlot, UiCampaign | null>;
}

export interface CommentReaction {
  emoji: string;
  count: number;
  reactedByCurrentUser: boolean;
}

export interface CommentItem {
  id: string;
  body: string;
  createdAt: string | null;
  editedAt?: string | null;
  user: {
    id: number;
    name: string;
    email: string;
    mentionAlias?: string | null;
  };
  parentId?: string | null;
  reactions: CommentReaction[];
  replies: CommentItem[];
}

export interface ActivityEntry {
  id: string;
  action: string;
  createdAt: string | null;
  user: {
    id: number;
    name: string;
    email: string;
    mentionAlias?: string | null;
  } | null;
  changes: Array<{
    field: string;
    label: string;
    from: string | null;
    to: string | null;
  }>;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  summary: string;
  timestamp: string;
  user: {
    id: number;
    name: string;
    email: string;
  } | null;
  resource: {
    type: string;
    label: string;
    id: string;
    url?: string | null;
  };
  changes: Array<{
    field: string;
    label: string;
    from: unknown;
    to: unknown;
  }>;
  context: {
    ip?: string | null;
    userAgent?: string | null;
    path?: string | null;
    extra?: Record<string, unknown>;
  };
}
