export type InvoiceStatus =
  | 'draft'
  | 'sent'
  | 'current'
  | 'overdue'
  | 'paid'
  | 'escalated';

export type InvoiceCategory = 'install' | 'repair' | 'maintenance' | 'emergency call';

export type PaymentMethod = 'e-transfer' | 'cheque' | 'card';

export type ChaseRung = 1 | 2 | 3;

export type ChaseStatus = 'drafted' | 'approved' | 'sent' | 'rejected';

export type JobStage = 'lead' | 'quoted' | 'scheduled' | 'completed' | 'invoiced';

export type ExpenseCategory = 'parts' | 'fuel' | 'subcontractor' | 'insurance' | 'software';

export interface Company {
  id: string;
  name: string;
  trade: string;
  city: string;
  ownerName: string;
}

export interface Customer {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  area: string;
}

export interface Invoice {
  id: string;
  number: string;
  customerId: string;
  amount: number;
  issuedDate: string;
  dueDate: string;
  status: InvoiceStatus;
  category: InvoiceCategory;
  notes: string;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  date: string;
  method: PaymentMethod;
}

export interface ChaseEvent {
  id: string;
  invoiceId: string;
  rung: ChaseRung;
  subject: string;
  body: string;
  status: ChaseStatus;
  createdBy: string;
  createdAt: string;
  approvedAt: string | null;
  approvedBy: string | null;
}

export interface Job {
  id: string;
  customerId: string;
  title: string;
  stage: JobStage;
  value: number;
  scheduledDate: string | null;
  /** The day the job entered its current stage. Drives the age in stage. */
  stageEnteredDate: string;
}

export interface Expense {
  id: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  note: string;
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  targetType: string;
  targetId: string;
  detail: string;
  at: string;
}

export interface Dataset {
  company: Company;
  customers: Customer[];
  invoices: Invoice[];
  payments: Payment[];
  chaseEvents: ChaseEvent[];
  jobs: Job[];
  expenses: Expense[];
  auditLog: AuditEntry[];
}

export interface AgingBucket {
  key: 'current' | 'd1_30' | 'd31_60' | 'd61_90' | 'd90_plus';
  label: string;
  count: number;
  total: number;
}

export interface LadderRung {
  rung: ChaseRung;
  label: string;
  triggerDay: number;
}

export interface NextRung extends LadderRung {
  /** Positive when the rung is already late, negative when it is still ahead. */
  dueInDays: number;
  state: 'late' | 'today' | 'upcoming';
}

export interface OverdueRow {
  invoiceId: string;
  number: string;
  customerName: string;
  customerArea: string;
  amount: number;
  daysOverdue: number;
  dueDate: string;
  category: InvoiceCategory;
  nextRung: NextRung | null;
  rungsSent: ChaseRung[];
}

export interface CategoryTotal<T extends string> {
  category: T;
  total: number;
}

export interface MoneyBoard {
  asOf: string;
  monthLabel: string;
  collected: { total: number; count: number };
  outstanding: { total: number; count: number };
  overdue: { total: number; count: number; oldestDays: number };
  aging: AgingBucket[];
  /** Payments this month, grouped into weeks of the month. */
  collectedByWeek: { label: string; total: number }[];
  /** Running totals through the month, one point per checkpoint date. */
  trend: { label: string; collected: number; overdue: number }[];
  pnl: {
    revenue: CategoryTotal<InvoiceCategory>[];
    revenueTotal: number;
    expenses: CategoryTotal<ExpenseCategory>[];
    expenseTotal: number;
    net: number;
  };
  overdueRows: OverdueRow[];
}
