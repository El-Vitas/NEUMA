'use client';

import { AGENT_RULES_PAGE_SCOPE_VALUES, AGENT_RULES_SCOPE, type AgentRulesPageScope } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { useId, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { AgentGuidesChecklist } from '@/shared/components/agents/agent-guides.checklist';
import { Button } from '@/shared/components/ui/button';
import { callAction, isActionSuccess } from '@/shared/lib/action-result';
import type { AgentGuideOption } from '@/shared/types/agent-guides.types';
import { setPageAgentGuidesAction } from '../server/actions/pages.agent-guides.actions';

interface IProps {
  readonly initialGuideIds?: null | readonly string[];
  readonly initialScope?: AgentRulesPageScope | null;
  readonly options: readonly AgentGuideOption[];
  readonly pageId: string;
  readonly spaceId: string;
}

export const PagesAgentGuidesPanelPicker = ({ initialGuideIds, initialScope, options, pageId, spaceId }: IProps) => {
  const t = useTranslations('pages.agentGuides');
  const [isPending, startTransition] = useTransition();
  const [guideIds, setGuideIds] = useState<readonly string[]>(initialGuideIds ?? []);
  const [scope, setScope] = useState<AgentRulesPageScope>(initialScope ?? AGENT_RULES_SCOPE.section);
  const scopeId = useId();

  const toggle = (guideId: string, isChosen: boolean): void => {
    setGuideIds((current) => (isChosen ? [...current, guideId] : current.filter((id) => id !== guideId)));
  };

  const save = (): void => {
    startTransition(async () => {
      const offered = guideIds.filter((guideId) => options.some((option) => option.id === guideId));
      const result = await callAction(() =>
        setPageAgentGuidesAction({ guideIds: [...offered], pageId, scope, spaceId }),
      );
      if (!isActionSuccess(result)) {
        toast.error(t('error'));
        return;
      }
      toast.success(t('saved'));
    });
  };

  return (
    <fieldset className="space-y-2" disabled={isPending}>
      <legend className="text-sm font-medium">{t('attachLabel')}</legend>
      {options.length === 0 && <p className="text-muted-foreground text-sm">{t('empty')}</p>}
      <AgentGuidesChecklist guideIds={guideIds} onToggle={toggle} options={options} />
      <label className="block text-sm font-medium" htmlFor={scopeId}>
        {t('scopeLabel')}
      </label>
      <select
        className="border-input bg-background min-h-11 w-full border px-2 text-sm"
        id={scopeId}
        onChange={(event) =>
          setScope(
            AGENT_RULES_PAGE_SCOPE_VALUES.find((value) => value === event.target.value) ?? AGENT_RULES_SCOPE.section,
          )
        }
        value={scope}
      >
        <option value={AGENT_RULES_SCOPE.page}>{t('scopePage')}</option>
        <option value={AGENT_RULES_SCOPE.section}>{t('scopeSection')}</option>
      </select>
      <div className="flex justify-end">
        <Button className="min-h-11" onClick={save} size="sm" type="button">
          {t('save')}
        </Button>
      </div>
    </fieldset>
  );
};
