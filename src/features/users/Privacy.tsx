import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import * as ep from '@/api/endpoints';
import { useCan } from '@/auth/AuthProvider';
import { Button, EmptyState, Field, Panel, TextInput, toast } from '@/components/ui';
import { errorMessage } from '@/lib/errors';
import { useInvalidatingMutation } from '@/hooks/useApi';

export function Privacy({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const canErase = useCan('erase');
  const [typed, setTyped] = useState('');
  const code = userId.slice(0, 8);
  const erase = useInvalidatingMutation(() => ep.privacy.erase(userId), [['user', userId]]);

  if (!canErase) return <EmptyState icon="lock" title={t('privacy.adminOnly')} />;

  return (
    <Panel title={t('privacy.title')} className="max-w-xl">
      <div className="space-y-4 p-4">
        <p className="text-ink2">{t('privacy.lead')}</p>
        <Field label={t('privacy.confirmLabel', { code })}>
          {({ id }) => <TextInput id={id} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />}
        </Field>
        <Button
          variant="danger"
          icon="trash"
          busy={erase.isPending}
          disabled={typed.trim() !== code}
          onClick={() =>
            erase.mutate(undefined, {
              onSuccess: () => {
                toast(t('privacy.erased'));
                void navigate('/users');
              },
              onError: (e) => toast(errorMessage(t, e).text, 'bad'),
            })
          }
        >
          {t('privacy.erase')}
        </Button>
      </div>
    </Panel>
  );
}
