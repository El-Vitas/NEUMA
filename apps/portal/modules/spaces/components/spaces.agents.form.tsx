'use client';

import { AGENT_RULES_MAX_LENGTH } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { type FormEvent, useId, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { AgentGuidesChecklist } from '@/shared/components/agents/agent-guides.checklist';
import { FormActions } from '@/shared/components/forms/form-actions';
import { PrimaryButton } from '@/shared/components/forms/primary-button';
import { callAction, isActionSuccess } from '@/shared/lib/action-result';
import type { AgentGuideOption } from '@/shared/types/agent-guides.types';
import { saveSpaceAgentContextAction } from '../server/actions/spaces.agents.actions';
import type { SpaceAgentContext } from '../types/spaces.types';

interface IProps {
  readonly context: SpaceAgentContext;
  readonly guides: readonly AgentGuideOption[];
  readonly spaceId: string;
}

export const SpacesAgentsForm = ({ context, guides, spaceId }: IProps) => {
  const t = useTranslations('spaces.agents');
  const [isPending, startTransition] = useTransition();
  const [rules, setRules] = useState(context.agentRules ?? '');
  const [guideIds, setGuideIds] = useState<readonly string[]>(context.guideIds);
  const rulesId = useId();

  const toggle = (guideId: string, isChosen: boolean): void => {
    setGuideIds((current) => (isChosen ? [...current, guideId] : current.filter((id) => id !== guideId)));
  };

  const save = (event: FormEvent): void => {
    event.preventDefault();
    startTransition(async () => {
      const offered = guideIds.filter((guideId) => guides.some((guide) => guide.id === guideId));
      const result = await callAction(() =>
        saveSpaceAgentContextAction({ agentRules: rules, guideIds: offered, spaceId }),
      );
      if (!isActionSuccess(result)) {
        toast.error(t('error'));
        return;
      }
      toast.success(t('saved'));
    });
  };

  return (
    <form className="space-y-4" onSubmit={save}>
      <div className="space-y-1">
        <label className="text-sm font-medium" htmlFor={rulesId}>
          {t('rulesLabel')}
        </label>
        <textarea
          className="border-input bg-background min-h-32 w-full border p-2 text-sm"
          disabled={isPending}
          id={rulesId}
          maxLength={AGENT_RULES_MAX_LENGTH}
          onChange={(event) => setRules(event.target.value)}
          placeholder={t('rulesPlaceholder')}
          value={rules}
        />
        <p className="text-muted-foreground text-xs">
          {t('count', { count: rules.length, max: AGENT_RULES_MAX_LENGTH })}
        </p>
      </div>
      <fieldset className="space-y-2" disabled={isPending}>
        <legend className="text-sm font-medium">{t('guidesLabel')}</legend>
        {guides.length === 0 && <p className="text-muted-foreground text-sm">{t('empty')}</p>}
        <AgentGuidesChecklist guideIds={guideIds} onToggle={toggle} options={guides} />
      </fieldset>
      <FormActions>
        <PrimaryButton disabled={isPending} type="submit">
          {isPending ? t('saving') : t('save')}
        </PrimaryButton>
      </FormActions>
    </form>
  );
};
