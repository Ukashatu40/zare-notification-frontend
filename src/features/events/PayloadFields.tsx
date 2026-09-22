import { useTranslation } from 'react-i18next';
import { Field, Select, TextInput } from '@/components/ui';
import type { FieldDef } from './catalog';

const LABELS = [
  'shortfall_amount', 'current_margin', 'required_margin', 'deadline', 'auto_square_off_time', 'positions_closed', 'stock_name', 'symbol',
  'qty', 'price', 'total', 'order_id', 'reason', 'company', 'amount', 'source', 'target_price', 'current_price', 'direction',
] as const;

/** Renders the details form for an event type; server-side errors arrive keyed by `payload.<field>`. */
export function PayloadFields({
  fields,
  values,
  errors,
  onChange,
}: {
  fields: readonly FieldDef[];
  values: Record<string, string>;
  errors: Record<string, string>;
  onChange: (name: string, value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const label = (LABELS as readonly string[]).includes(f.name) ? t(`events.fields.${f.name as 'symbol'}`) : f.name;
        return (
          <Field key={f.name} label={label} error={errors[f.name]}>
            {({ id, describedBy, invalid }) =>
              f.kind === 'direction' ? (
                <Select id={id} value={values[f.name] ?? 'ABOVE'} onChange={(e) => onChange(f.name, e.target.value)} aria-describedby={describedBy} invalid={invalid}>
                  <option value="ABOVE">{t('events.fields.above')}</option>
                  <option value="BELOW">{t('events.fields.below')}</option>
                </Select>
              ) : (
                <TextInput
                  id={id}
                  type={f.kind === 'number' ? 'number' : f.kind === 'datetime' ? 'datetime-local' : 'text'}
                  inputMode={f.kind === 'number' ? 'decimal' : undefined}
                  step={f.kind === 'number' ? 'any' : undefined}
                  value={values[f.name] ?? ''}
                  onChange={(e) => onChange(f.name, e.target.value)}
                  aria-describedby={describedBy}
                  invalid={invalid}
                />
              )
            }
          </Field>
        );
      })}
    </div>
  );
}
