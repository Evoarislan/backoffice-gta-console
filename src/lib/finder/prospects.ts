export type SignalKind = 'hiring' | 'reviews' | 'growth' | 'tooling';
export interface Signal { kind: SignalKind; label: string; evidence: string; }
export interface Prospect {
  id: string; company: string; city: string; trade: string; crew: number;
  ownerFirstName: string; fit: number; overduePain: string; painMonthly: number;
  signals: Signal[]; pitch: string;
}
export const SIGNAL_LABEL: Record<SignalKind,string> = {
  hiring:'Hiring', reviews:'Billing reviews', growth:'Crew growth', tooling:'Jobber / QuickBooks',
};
function pitch(owner:string, hook:string){
  return `Hi ${owner}, noticed ${hook}. We help GTA trades companies chase overdue invoices so owners do not have to. You approve every message and call, we never touch the money. It is $59 a month, and if we do not collect at least $59 in overdue invoices in the first 30 days, that month is refunded. Worth a quick look?`;
}
export const PROSPECTS: Prospect[] = [
 {id:'p1',company:'Lakeshore Mechanical (demo)',city:'Etobicoke',trade:'HVAC',crew:18,ownerFirstName:'Marco',fit:92,overduePain:'High',painMonthly:24000,signals:[
   {kind:'hiring',label:'Hiring bookkeeper',evidence:'Demo signal: part-time bookkeeper posting, 12 days open'},
   {kind:'tooling',label:'Jobber mentioned',evidence:'Demo signal: Jobber named on services page'},
   {kind:'growth',label:'Crew growing',evidence:'Demo signal: two technician postings this month'}],
  pitch:pitch('Marco','you are hiring a bookkeeper while the crew grows')},
 {id:'p2',company:'Don Valley Plumbing (demo)',city:'North York',trade:'Plumbing',crew:12,ownerFirstName:'Priya',fit:88,overduePain:'High',painMonthly:18500,signals:[
   {kind:'reviews',label:'Billing complaints',evidence:'Demo signal: 3 reviews mention late or confusing invoices'},
   {kind:'tooling',label:'QuickBooks mentioned',evidence:'Demo signal: QuickBooks named in job posting'}],
  pitch:pitch('Priya','a few reviews mention invoice confusion')},
 {id:'p3',company:'Scarborough Roof Works (demo)',city:'Scarborough',trade:'Roofing',crew:22,ownerFirstName:'Dave',fit:84,overduePain:'High',painMonthly:31000,signals:[
   {kind:'growth',label:'Crew growing',evidence:'Demo signal: second crew added this season'},
   {kind:'hiring',label:'Hiring office admin',evidence:'Demo signal: office admin posting mentions collections'}],
  pitch:pitch('Dave','the second crew means twice the invoices to chase')},
 {id:'p4',company:'Mississauga Electric Co. (demo)',city:'Mississauga',trade:'Electrical',crew:9,ownerFirstName:'Sam',fit:79,overduePain:'Medium',painMonthly:12000,signals:[
   {kind:'tooling',label:'Jobber mentioned',evidence:'Demo signal: online booking powered by Jobber'},
   {kind:'reviews',label:'Billing complaints',evidence:'Demo signal: review says final invoice took weeks'}],
  pitch:pitch('Sam','final invoices seem to take a while to land')},
 {id:'p5',company:'Vaughan Heating Group (demo)',city:'Vaughan',trade:'HVAC',crew:15,ownerFirstName:'Elena',fit:76,overduePain:'Medium',painMonthly:15800,signals:[
   {kind:'hiring',label:'Hiring bookkeeper',evidence:'Demo signal: bookkeeper posting reposted twice'},
   {kind:'growth',label:'Crew growing',evidence:'Demo signal: new service area page added'}],
  pitch:pitch('Elena','the bookkeeper role has been reposted')},
 {id:'p6',company:'Brampton Drain Pros (demo)',city:'Brampton',trade:'Plumbing',crew:7,ownerFirstName:'Raj',fit:71,overduePain:'Medium',painMonthly:9400,signals:[
   {kind:'reviews',label:'Billing complaints',evidence:'Demo signal: 2 reviews mention payment follow-up'}],
  pitch:pitch('Raj','payment follow-up comes up in reviews')},
 {id:'p7',company:'Markham Climate (demo)',city:'Markham',trade:'HVAC',crew:11,ownerFirstName:'Grace',fit:68,overduePain:'Medium',painMonthly:11000,signals:[
   {kind:'tooling',label:'QuickBooks mentioned',evidence:'Demo signal: QuickBooks mentioned on careers page'},
   {kind:'growth',label:'Crew growing',evidence:'Demo signal: apprentice hiring this quarter'}],
  pitch:pitch('Grace','the team is growing and billing usually lags behind')},
 {id:'p8',company:'Oakville Reno Trades (demo)',city:'Oakville',trade:'Renovation',crew:6,ownerFirstName:'Tom',fit:61,overduePain:'Low',painMonthly:6200,signals:[
   {kind:'growth',label:'Crew growing',evidence:'Demo signal: first project manager hired'}],
  pitch:pitch('Tom','a first project manager usually means more invoices in flight')},
];
