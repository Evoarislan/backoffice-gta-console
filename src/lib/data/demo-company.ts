import { addDays, startOfMonth } from '../date';
import type {
  AuditEntry,
  ChaseEvent,
  Customer,
  Dataset,
  Expense,
  ExpenseCategory,
  Invoice,
  InvoiceCategory,
  Job,
  JobStage,
  Payment,
  PaymentMethod,
} from '../domain/types';
import { DEMO_COMPANY } from './company';

type CustomerSeed = Omit<Customer, 'id'> & { key: string };

const CUSTOMERS: CustomerSeed[] = [
  { key: 'cus_01', name: 'Humber Bay Property Group', contactName: 'Priya Raman', email: 'priya@humberbaypg.example', phone: '(416) 555-0141', area: 'Etobicoke' },
  { key: 'cus_02', name: 'Lakeshore Restaurant Co.', contactName: 'Marco DiSalvo', email: 'marco@lakeshorerestaurant.example', phone: '(416) 555-0172', area: 'Toronto' },
  { key: 'cus_03', name: 'Maple Ridge Condominium Corp', contactName: 'Sandra Boileau', email: 'sandra@mapleridgecondo.example', phone: '(416) 555-0189', area: 'North York' },
  { key: 'cus_04', name: 'Glen Abbey Homeowners', contactName: 'Alan Whitmore', email: 'alan.whitmore@example.com', phone: '(905) 555-0113', area: 'Oakville' },
  { key: 'cus_05', name: 'Yorkville Dental Studio', contactName: 'Dr. Helen Park', email: 'helen@yorkvilledental.example', phone: '(416) 555-0164', area: 'Toronto' },
  { key: 'cus_06', name: 'Brampton Freight Services', contactName: 'Gurpreet Sandhu', email: 'gurpreet@bramptonfreight.example', phone: '(905) 555-0138', area: 'Brampton' },
  { key: 'cus_07', name: 'The Copper Kettle Cafe', contactName: 'Erin MacNeil', email: 'erin@copperkettle.example', phone: '(905) 555-0127', area: 'Mississauga' },
  { key: 'cus_08', name: 'Stonegate Property Management', contactName: 'Devon Clarke', email: 'devon@stonegatepm.example', phone: '(416) 555-0196', area: 'Scarborough' },
  { key: 'cus_09', name: 'Rouge Valley Bakery', contactName: 'Sofia Lombardi', email: 'sofia@rougevalleybakery.example', phone: '(905) 555-0154', area: 'Pickering' },
  { key: 'cus_10', name: 'Kingsway Physiotherapy', contactName: 'Nadia Haddad', email: 'nadia@kingswayphysio.example', phone: '(416) 555-0119', area: 'Etobicoke' },
  { key: 'cus_11', name: 'Port Credit Marina Club', contactName: 'Ted Halloran', email: 'ted@portcreditmarina.example', phone: '(905) 555-0166', area: 'Mississauga' },
  { key: 'cus_12', name: 'Viscount Court Condos', contactName: 'Barb Klemp', email: 'barb@viscountcourt.example', phone: '(416) 555-0108', area: 'Etobicoke' },
  { key: 'cus_13', name: 'Meadowvale Family Home', contactName: 'Chris Doucette', email: 'chris.doucette@example.com', phone: '(905) 555-0182', area: 'Mississauga' },
  { key: 'cus_14', name: 'Junction Craft Brewing', contactName: 'Sam Okonkwo', email: 'sam@junctioncraft.example', phone: '(416) 555-0177', area: 'Toronto' },
  { key: 'cus_15', name: 'Don Mills Montessori', contactName: 'Laura Chen', email: 'laura@donmillsmontessori.example', phone: '(416) 555-0132', area: 'North York' },
  { key: 'cus_16', name: 'Scarborough Auto Depot', contactName: 'Raj Patel', email: 'raj@scarboroughautodepot.example', phone: '(416) 555-0159', area: 'Scarborough' },
  { key: 'cus_17', name: 'High Park Townhomes', contactName: 'Melanie Fraser', email: 'melanie@highparktownhomes.example', phone: '(416) 555-0148', area: 'Toronto' },
  { key: 'cus_18', name: 'Aurora Event Hall', contactName: 'Yvonne Belanger', email: 'yvonne@auroraeventhall.example', phone: '(905) 555-0193', area: 'Vaughan' },
  { key: 'cus_19', name: 'Meadowbrook Retirement Home', contactName: 'Gordon Reid', email: 'gordon@meadowbrookretirement.example', phone: '(905) 555-0151', area: 'Markham' },
  { key: 'cus_20', name: 'Leslieville Flower Market', contactName: 'Tam Nguyen', email: 'tam@leslievilleflowers.example', phone: '(416) 555-0125', area: 'Toronto' },
  { key: 'cus_21', name: 'Oakville Boat Works', contactName: 'Kevin Brody', email: 'kevin@oakvilleboatworks.example', phone: '(905) 555-0171', area: 'Oakville' },
  { key: 'cus_22', name: 'Richmond Hill Swim Academy', contactName: 'Dana Petrescu', email: 'dana@rhswimacademy.example', phone: '(905) 555-0107', area: 'Richmond Hill' },
];

type OverdueSeed = {
  key: string;
  customer: string;
  amount: number;
  daysOverdue: number;
  category: InvoiceCategory;
  notes: string;
};

const OVERDUE: OverdueSeed[] = [
  { key: 'inv_ov_01', customer: 'cus_03', amount: 6850, daysOverdue: 97, category: 'install', notes: 'Rooftop unit replacement, two days on site.' },
  { key: 'inv_ov_02', customer: 'cus_08', amount: 5400, daysOverdue: 92, category: 'install', notes: 'Make-up air unit for the lobby.' },
  { key: 'inv_ov_03', customer: 'cus_16', amount: 4900, daysOverdue: 74, category: 'install', notes: 'Shop bay heater install.' },
  { key: 'inv_ov_04', customer: 'cus_11', amount: 4200, daysOverdue: 63, category: 'repair', notes: 'Compressor swap, clubhouse.' },
  { key: 'inv_ov_05', customer: 'cus_12', amount: 3600, daysOverdue: 52, category: 'install', notes: 'Corridor supply fan install.' },
  { key: 'inv_ov_06', customer: 'cus_15', amount: 3150, daysOverdue: 44, category: 'repair', notes: 'Boiler controls repair.' },
  { key: 'inv_ov_07', customer: 'cus_17', amount: 2800, daysOverdue: 33, category: 'maintenance', notes: 'Fall maintenance, 12 units.' },
  { key: 'inv_ov_08', customer: 'cus_19', amount: 2250, daysOverdue: 26, category: 'repair', notes: 'Dining room exhaust fan repair.' },
  { key: 'inv_ov_09', customer: 'cus_05', amount: 1750, daysOverdue: 21, category: 'maintenance', notes: 'Quarterly filter and belt service.' },
  { key: 'inv_ov_10', customer: 'cus_07', amount: 1200, daysOverdue: 17, category: 'repair', notes: 'Furnace ignitor and sensor.' },
  { key: 'inv_ov_11', customer: 'cus_06', amount: 950, daysOverdue: 12, category: 'emergency call', notes: 'After hours call, dock heater down.' },
  { key: 'inv_ov_12', customer: 'cus_21', amount: 620, daysOverdue: 9, category: 'repair', notes: 'Thermostat replacement.' },
  { key: 'inv_ov_13', customer: 'cus_22', amount: 480, daysOverdue: 6, category: 'maintenance', notes: 'Pool hall dehumidifier check.' },
  { key: 'inv_ov_14', customer: 'cus_13', amount: 300, daysOverdue: 3, category: 'emergency call', notes: 'After hours no heat call.' },
];

type CurrentSeed = {
  key: string;
  customer: string;
  amount: number;
  issuedDaysAgo: number;
  dueInDays: number;
  category: InvoiceCategory;
  notes: string;
};

const CURRENT: CurrentSeed[] = [
  { key: 'inv_cu_01', customer: 'cus_01', amount: 3400, issuedDaysAgo: 3, dueInDays: 27, category: 'maintenance', notes: 'Monthly building service, three sites.' },
  { key: 'inv_cu_02', customer: 'cus_03', amount: 2750, issuedDaysAgo: 6, dueInDays: 24, category: 'install', notes: 'Boiler room pump install.' },
  { key: 'inv_cu_03', customer: 'cus_10', amount: 1980, issuedDaysAgo: 2, dueInDays: 28, category: 'repair', notes: 'Heat pump repair, treatment rooms.' },
  { key: 'inv_cu_04', customer: 'cus_05', amount: 4600, issuedDaysAgo: 8, dueInDays: 22, category: 'install', notes: 'Suite 2 rooftop unit install.' },
  { key: 'inv_cu_05', customer: 'cus_14', amount: 1250, issuedDaysAgo: 1, dueInDays: 29, category: 'maintenance', notes: 'Brew house ventilation service.' },
  { key: 'inv_cu_06', customer: 'cus_18', amount: 2250, issuedDaysAgo: 5, dueInDays: 25, category: 'repair', notes: 'Hall air handler repair.' },
  { key: 'inv_cu_07', customer: 'cus_19', amount: 3150, issuedDaysAgo: 4, dueInDays: 26, category: 'maintenance', notes: 'Quarterly service, both wings.' },
  { key: 'inv_cu_08', customer: 'cus_04', amount: 1120, issuedDaysAgo: 7, dueInDays: 23, category: 'emergency call', notes: 'Sunday no cool call.' },
  { key: 'inv_cu_09', customer: 'cus_20', amount: 900, issuedDaysAgo: 2, dueInDays: 28, category: 'repair', notes: 'Cooler door heater repair.' },
];

type PaidSeed = {
  key: string;
  customer: string;
  amount: number;
  issuedDaysAgo: number;
  paidOffset: number;
  category: InvoiceCategory;
  method: PaymentMethod;
  notes: string;
};

const PAID: PaidSeed[] = [
  { key: 'inv_pd_01', customer: 'cus_01', amount: 3200, issuedDaysAgo: 40, paidOffset: 2, category: 'install', method: 'e-transfer', notes: 'Common area heat pump install.' },
  { key: 'inv_pd_02', customer: 'cus_02', amount: 1450, issuedDaysAgo: 26, paidOffset: 1, category: 'repair', method: 'e-transfer', notes: 'Kitchen exhaust repair.' },
  { key: 'inv_pd_03', customer: 'cus_09', amount: 2875, issuedDaysAgo: 44, paidOffset: 9, category: 'install', method: 'cheque', notes: 'Proofing room cooler install.' },
  { key: 'inv_pd_04', customer: 'cus_04', amount: 1980, issuedDaysAgo: 33, paidOffset: 3, category: 'maintenance', method: 'card', notes: 'Furnace and AC service.' },
  { key: 'inv_pd_05', customer: 'cus_18', amount: 5400, issuedDaysAgo: 38, paidOffset: 6, category: 'install', method: 'cheque', notes: 'Hall rooftop unit install.' },
  { key: 'inv_pd_06', customer: 'cus_14', amount: 640, issuedDaysAgo: 19, paidOffset: 1, category: 'emergency call', method: 'e-transfer', notes: 'After hours glycol leak call.' },
  { key: 'inv_pd_07', customer: 'cus_10', amount: 4120, issuedDaysAgo: 41, paidOffset: 8, category: 'install', method: 'card', notes: 'Ducted heat pump install.' },
  { key: 'inv_pd_08', customer: 'cus_06', amount: 2250, issuedDaysAgo: 29, paidOffset: 4, category: 'maintenance', method: 'e-transfer', notes: 'Warehouse unit service.' },
  { key: 'inv_pd_09', customer: 'cus_20', amount: 1875, issuedDaysAgo: 22, paidOffset: 2, category: 'repair', method: 'e-transfer', notes: 'Cooler compressor repair.' },
  { key: 'inv_pd_10', customer: 'cus_01', amount: 7600, issuedDaysAgo: 44, paidOffset: 10, category: 'install', method: 'cheque', notes: 'Two suite fan coil replacements.' },
  { key: 'inv_pd_11', customer: 'cus_13', amount: 980, issuedDaysAgo: 16, paidOffset: 0, category: 'emergency call', method: 'card', notes: 'Same day furnace repair.' },
  { key: 'inv_pd_12', customer: 'cus_07', amount: 3125, issuedDaysAgo: 35, paidOffset: 5, category: 'maintenance', method: 'e-transfer', notes: 'Hood and make-up air service.' },
  { key: 'inv_pd_13', customer: 'cus_22', amount: 1560, issuedDaysAgo: 24, paidOffset: 3, category: 'repair', method: 'card', notes: 'Pool hall heater repair.' },
  { key: 'inv_pd_14', customer: 'cus_15', amount: 2480, issuedDaysAgo: 30, paidOffset: 7, category: 'maintenance', method: 'cheque', notes: 'Fall service, three classrooms.' },
  { key: 'inv_pd_15', customer: 'cus_21', amount: 1250, issuedDaysAgo: 18, paidOffset: 2, category: 'repair', method: 'e-transfer', notes: 'Boat shed heater repair.' },
  { key: 'inv_pd_16', customer: 'cus_12', amount: 4380, issuedDaysAgo: 36, paidOffset: 9, category: 'install', method: 'cheque', notes: 'Garage exhaust fan install.' },
  { key: 'inv_pd_17', customer: 'cus_08', amount: 7135, issuedDaysAgo: 42, paidOffset: 10, category: 'install', method: 'e-transfer', notes: 'Rooftop unit and curb adapter.' },
];

const EXPENSES: Array<{
  id: string;
  category: ExpenseCategory;
  amount: number;
  offset: number;
  note: string;
}> = [
  { id: 'exp_01', category: 'parts', amount: 5100, offset: 9, note: 'Two rooftop units, Maple Ridge' },
  { id: 'exp_02', category: 'parts', amount: 2500, offset: 4, note: 'Compressors and controls' },
  { id: 'exp_03', category: 'subcontractor', amount: 5400, offset: 7, note: 'Crane and rigging, two jobs' },
  { id: 'exp_04', category: 'fuel', amount: 2100, offset: 8, note: 'Van fleet fuel' },
  { id: 'exp_05', category: 'insurance', amount: 2450, offset: 1, note: 'Monthly liability premium' },
  { id: 'exp_06', category: 'software', amount: 1150, offset: 10, note: 'Dispatch and accounting seats' },
];

const JOBS: Array<{
  id: string;
  customer: string;
  title: string;
  stage: JobStage;
  value: number;
  scheduledOffset: number | null;
  stageAgeDays: number;
}> = [
  { id: 'job_01', customer: 'cus_04', title: 'Furnace replacement estimate', stage: 'lead', value: 6200, scheduledOffset: null, stageAgeDays: 12 },
  { id: 'job_02', customer: 'cus_19', title: 'Boiler service contract', stage: 'lead', value: 4800, scheduledOffset: null, stageAgeDays: 6 },
  { id: 'job_03', customer: 'cus_13', title: 'Cold climate heat pump quote', stage: 'lead', value: 9500, scheduledOffset: null, stageAgeDays: 3 },
  { id: 'job_04', customer: 'cus_02', title: 'Rooftop unit repair', stage: 'quoted', value: 7600, scheduledOffset: null, stageAgeDays: 14 },
  { id: 'job_05', customer: 'cus_10', title: 'Duct cleaning and sealing', stage: 'quoted', value: 1450, scheduledOffset: null, stageAgeDays: 9 },
  { id: 'job_06', customer: 'cus_17', title: 'Make-up air unit replacement', stage: 'quoted', value: 8400, scheduledOffset: null, stageAgeDays: 7 },
  { id: 'job_07', customer: 'cus_21', title: 'Clubhouse HVAC upgrade', stage: 'quoted', value: 5200, scheduledOffset: null, stageAgeDays: 4 },
  { id: 'job_08', customer: 'cus_09', title: 'Walk-in cooler condenser', stage: 'scheduled', value: 3800, scheduledOffset: 3, stageAgeDays: 5 },
  { id: 'job_09', customer: 'cus_11', title: 'Clubhouse boiler swap', stage: 'scheduled', value: 6900, scheduledOffset: 5, stageAgeDays: 6 },
  { id: 'job_10', customer: 'cus_22', title: 'Pool hall dehumidifier', stage: 'scheduled', value: 2700, scheduledOffset: 8, stageAgeDays: 8 },
  { id: 'job_11', customer: 'cus_16', title: 'Shop exhaust fan replacement', stage: 'completed', value: 1200, scheduledOffset: -2, stageAgeDays: 2 },
  { id: 'job_12', customer: 'cus_07', title: 'Cafe furnace tune-up', stage: 'completed', value: 400, scheduledOffset: -4, stageAgeDays: 4 },
];

/** A date inside the current month, at most `offset` days after the first. */
function monthDate(asOf: string, offset: number): string {
  const dayOfMonth = Number(asOf.slice(8, 10));
  const safeOffset = Math.min(offset, Math.max(dayOfMonth - 1, 0));
  return addDays(startOfMonth(asOf), safeOffset);
}

function invoiceNumber(index: number): string {
  return `NP-${1001 + index}`;
}

export function buildDemoDataset(asOf: string): Dataset {
  const customers: Customer[] = CUSTOMERS.map(({ key, ...rest }) => ({ id: key, ...rest }));

  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  const chaseEvents: ChaseEvent[] = [];

  OVERDUE.forEach((seed) => {
    const dueDate = addDays(asOf, -seed.daysOverdue);
    invoices.push({
      id: seed.key,
      number: '',
      customerId: seed.customer,
      amount: seed.amount,
      issuedDate: addDays(dueDate, -30),
      dueDate,
      status: 'overdue',
      category: seed.category,
      notes: seed.notes,
    });
  });

  PAID.forEach((seed, index) => {
    invoices.push({
      id: seed.key,
      number: '',
      customerId: seed.customer,
      amount: seed.amount,
      issuedDate: addDays(asOf, -seed.issuedDaysAgo),
      dueDate: addDays(asOf, -seed.issuedDaysAgo + 30),
      status: 'paid',
      category: seed.category,
      notes: seed.notes,
    });
    payments.push({
      id: `pay_${String(index + 1).padStart(2, '0')}`,
      invoiceId: seed.key,
      amount: seed.amount,
      date: monthDate(asOf, seed.paidOffset),
      method: seed.method,
    });
  });

  CURRENT.forEach((seed) => {
    invoices.push({
      id: seed.key,
      number: '',
      customerId: seed.customer,
      amount: seed.amount,
      issuedDate: addDays(asOf, -seed.issuedDaysAgo),
      dueDate: addDays(asOf, seed.dueInDays),
      status: 'current',
      category: seed.category,
      notes: seed.notes,
    });
  });

  // Number the invoices in the order they went out.
  const numbered = [...invoices].sort((a, b) =>
    a.issuedDate === b.issuedDate ? 0 : a.issuedDate < b.issuedDate ? -1 : 1,
  );
  numbered.forEach((invoice, index) => {
    invoice.number = invoiceNumber(index);
  });

  // Chase history: rung 1 on the six oldest, rung 2 on the two oldest of those.
  const ladderTargets = [
    { key: 'inv_ov_01', daysOverdue: 97, rungs: [1, 2] },
    { key: 'inv_ov_02', daysOverdue: 92, rungs: [1, 2] },
    { key: 'inv_ov_03', daysOverdue: 74, rungs: [1] },
    { key: 'inv_ov_04', daysOverdue: 63, rungs: [1] },
    { key: 'inv_ov_05', daysOverdue: 52, rungs: [1] },
    { key: 'inv_ov_06', daysOverdue: 44, rungs: [1] },
  ];

  ladderTargets.forEach((target) => {
    const invoice = invoices.find((entry) => entry.id === target.key);
    if (!invoice) return;

    target.rungs.forEach((rung) => {
      const triggerDay = rung === 1 ? 7 : rung === 2 ? 21 : 45;
      const sentDate = addDays(invoice.dueDate, triggerDay);
      const subject =
        rung === 1
          ? `Invoice ${invoice.number} is past due`
          : rung === 2
            ? `Second notice: invoice ${invoice.number}`
            : `Final notice before collections: invoice ${invoice.number}`;
      const body =
        rung === 1
          ? `Hi ${customers.find((c) => c.id === invoice.customerId)?.contactName ?? 'there'}, invoice ${invoice.number} for $${invoice.amount.toLocaleString('en-CA')} was due on ${invoice.dueDate}. Could you confirm when payment goes out? Thanks, NorthPeak Heating and Air.`
          : `Hi again, invoice ${invoice.number} for $${invoice.amount.toLocaleString('en-CA')} is now well past due. Please reply with a payment date this week or let us know what is holding it up. Thanks, Dan Whitfield, NorthPeak Heating and Air.`;

      chaseEvents.push({
        id: `chase_${target.key}_${rung}`,
        invoiceId: invoice.id,
        rung: rung as ChaseEvent['rung'],
        subject,
        body,
        status: 'sent',
        createdBy: 'Chase agent',
        createdAt: addDays(sentDate, -1),
        approvedAt: sentDate,
        approvedBy: 'Dan Whitfield',
      });
    });
  });

  const jobs: Job[] = JOBS.map((seed) => ({
    id: seed.id,
    customerId: seed.customer,
    title: seed.title,
    stage: seed.stage,
    value: seed.value,
    scheduledDate:
      seed.scheduledOffset === null ? null : addDays(asOf, seed.scheduledOffset),
    stageEnteredDate: addDays(asOf, -seed.stageAgeDays),
  }));

  const expenses: Expense[] = EXPENSES.map((seed) => ({
    id: seed.id,
    category: seed.category,
    amount: seed.amount,
    date: monthDate(asOf, seed.offset),
    note: seed.note,
  }));

  const auditLog: AuditEntry[] = chaseEvents
    .filter((event) => event.rung === 2)
    .map((event, index) => ({
      id: `audit_${index + 1}`,
      actor: 'Dan Whitfield',
      action: 'chase.sent',
      targetType: 'chase_event',
      targetId: event.id,
      detail: `Rung 2 sent on ${event.invoiceId}.`,
      at: event.approvedAt ?? event.createdAt,
    }));

  return {
    company: DEMO_COMPANY,
    customers,
    invoices,
    payments,
    chaseEvents,
    jobs,
    expenses,
    auditLog,
  };
}
