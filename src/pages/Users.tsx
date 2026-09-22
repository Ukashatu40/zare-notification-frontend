import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Field, PageHeader, Panel, TextInput } from '@/components/ui';
import { isUuid } from '@/lib/format';
import { useRecentUsers } from '@/lib/recentUsers';

export default function Users() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const recent = useRecentUsers();
  const [id, setId] = useState('');
  const [invalid, setInvalid] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    const v = id.trim();
    if (!isUuid(v)) return setInvalid(true);
    void navigate(`/users/${v}`);
  }

  return (
    <>
      <PageHeader title={t('users.title')} lead={t('users.lead')} />
      <form onSubmit={submit} className="flex max-w-xl flex-wrap items-end gap-3" noValidate>
        <div className="min-w-64 flex-1">
          <Field label={t('users.label')} error={invalid ? t('users.invalid') : undefined}>
            {({ id: fid, describedBy, invalid: bad }) => (
              <TextInput
                id={fid}
                value={id}
                onChange={(e) => {
                  setId(e.target.value);
                  setInvalid(false);
                }}
                placeholder="36d89330-b487-4835-a231-197dc9834cae"
                spellCheck={false}
                autoComplete="off"
                aria-describedby={describedBy}
                invalid={bad}
              />
            )}
          </Field>
        </div>
        <Button type="submit" variant="primary" icon="users" disabled={id.trim() === ''}>
          {t('users.open')}
        </Button>
      </form>

      <Panel title={t('users.recent')} className="mt-8 max-w-xl">
        {recent.length === 0 ? (
          <p className="px-4 py-4 text-ink2">{t('users.noRecent')}</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((r) => (
              <li key={r}>
                <Link to={`/users/${r}`} className="block px-4 py-2.5 tnum text-dye hover:bg-sunken">
                  {r}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
