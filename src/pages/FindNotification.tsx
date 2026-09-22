import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button, Field, PageHeader, TextInput } from '@/components/ui';
import { isUuid } from '@/lib/format';

export default function FindNotification() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [id, setId] = useState('');
  const [invalid, setInvalid] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    const v = id.trim();
    if (!isUuid(v)) return setInvalid(true);
    void navigate(`/notifications/${v}`);
  }

  return (
    <>
      <PageHeader title={t('find.title')} lead={t('find.lead')} />
      <form onSubmit={submit} className="flex max-w-xl flex-wrap items-end gap-3" noValidate>
        <div className="min-w-64 flex-1">
          <Field label={t('find.label')} error={invalid ? t('find.invalid') : undefined}>
            {({ id: fid, describedBy, invalid: bad }) => (
              <TextInput
                id={fid}
                value={id}
                onChange={(e) => {
                  setId(e.target.value);
                  setInvalid(false);
                }}
                placeholder="9c42b07d-4fa1-42c7-b641-af41f81ae967"
                spellCheck={false}
                autoComplete="off"
                aria-describedby={describedBy}
                invalid={bad}
              />
            )}
          </Field>
        </div>
        <Button type="submit" variant="primary" icon="search" disabled={id.trim() === ''}>
          {t('find.submit')}
        </Button>
      </form>
    </>
  );
}
