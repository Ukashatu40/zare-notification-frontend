/*
 * The events this console can send. Field names are exactly what the backend's Zod
 * validators require (src/events/validators/event-payload.validator.ts): the server
 * stays the authority, this only shapes the form and gives sensible defaults.
 */
export type FieldKind = 'number' | 'text' | 'datetime' | 'list' | 'direction';

export interface FieldDef {
  name: string;
  kind: FieldKind;
  /** Default value for the form; a function so dates are relative to now. */
  initial: () => string;
  optional?: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');
export const toLocalInput = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const inHours = (h: number) => () => toLocalInput(new Date(Date.now() + h * 3_600_000));

const margin: FieldDef[] = [
  { name: 'shortfall_amount', kind: 'number', initial: () => '125000' },
  { name: 'current_margin', kind: 'number', initial: () => '375000' },
  { name: 'required_margin', kind: 'number', initial: () => '500000' },
  { name: 'deadline', kind: 'datetime', initial: inHours(2) },
  { name: 'auto_square_off_time', kind: 'datetime', initial: inHours(3) },
];
const orderId = (): FieldDef => ({ name: 'order_id', kind: 'text', initial: () => `ORD-${Date.now().toString(36).toUpperCase()}` });
const orderExecuted: FieldDef[] = [
  { name: 'stock_name', kind: 'text', initial: () => 'Dangote Cement' },
  { name: 'symbol', kind: 'text', initial: () => 'DANGCEM' },
  { name: 'qty', kind: 'number', initial: () => '100' },
  { name: 'price', kind: 'number', initial: () => '520' },
  { name: 'total', kind: 'number', initial: () => '52000' },
  orderId(),
];
const priceAlert: FieldDef[] = [
  { name: 'symbol', kind: 'text', initial: () => 'MTNN' },
  { name: 'stock_name', kind: 'text', initial: () => 'MTN Nigeria', optional: true },
  { name: 'target_price', kind: 'number', initial: () => '250' },
  { name: 'current_price', kind: 'number', initial: () => '252' },
  { name: 'direction', kind: 'direction', initial: () => 'ABOVE' },
];

interface EventDef {
  priority: 1 | 2 | 3 | 5;
  fields: readonly FieldDef[];
}

export const EVENT_CATALOG = {
  'RISK-001': { priority: 1, fields: margin },
  'RISK-002': { priority: 1, fields: margin },
  'RISK-003': { priority: 1, fields: [{ name: 'positions_closed', kind: 'list', initial: () => 'DANGCEM, MTNN' }] },
  'TXNX-001': { priority: 2, fields: orderExecuted },
  'TXNX-002': { priority: 2, fields: orderExecuted },
  'TXNX-003': { priority: 2, fields: [orderId(), { name: 'reason', kind: 'text', initial: () => 'Insufficient funds' }] },
  'TXNX-004': {
    priority: 3,
    fields: [
      { name: 'company', kind: 'text', initial: () => 'Zenith Bank' },
      { name: 'amount', kind: 'number', initial: () => '4500' },
    ],
  },
  'TXNX-005': {
    priority: 2,
    fields: [
      { name: 'amount', kind: 'number', initial: () => '200000' },
      { name: 'source', kind: 'text', initial: () => 'Paystack' },
    ],
  },
  'MKTX-001': { priority: 3, fields: priceAlert },
  'MKTX-002': { priority: 3, fields: priceAlert },
} as const satisfies Record<string, EventDef>;

export type EventType = keyof typeof EVENT_CATALOG;
export const EVENT_TYPES = Object.keys(EVENT_CATALOG) as EventType[];

export const initialValues = (fields: readonly FieldDef[]): Record<string, string> =>
  Object.fromEntries(fields.map((f) => [f.name, f.initial()]));

/** Turns form text into the JSON the API expects. Unparseable numbers are sent as-is so the server can say so. */
export function buildPayload(fields: readonly FieldDef[], values: Record<string, string>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const raw = (values[f.name] ?? '').trim();
    if (raw === '' && f.optional) continue;
    switch (f.kind) {
      case 'number':
        out[f.name] = raw === '' ? undefined : Number.isFinite(Number(raw)) ? Number(raw) : raw;
        break;
      case 'datetime':
        out[f.name] = raw === '' ? undefined : new Date(raw).toISOString();
        break;
      case 'list':
        out[f.name] = raw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((symbol) => ({ symbol }));
        break;
      default:
        out[f.name] = raw;
    }
  }
  return out;
}
