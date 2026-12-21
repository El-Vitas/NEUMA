'use client';

import { AGENT_RULES_MAX_LENGTH, AGENT_RULES_SCOPE, type AgentRulesScope } from '@neuma/shared';
import { ScrollText } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/shared/components/ui/button';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/shared/components/ui/popover';
import { callAction, isActionSuccess } from '@/shared/lib/action-result';
import { usePagesAgentRulesPanelState } from '../hooks/use.pages.agent-rules-state';
import { setPageAgentRulesAction } from '../server/actions/pages.agent-rules.actions';

interface IProps {
  readonly canEdit: boolean;
  readonly canManageAgentRules?: boolean;
  readonly initialRules?: null | string;
  readonly initialScope?: AgentRulesScope | null;
  readonly pageId: string;
  readonly spaceId: string;
}

export const PagesAgentRulesPanel = ({
  canEdit,
  canManageAgentRules = false,
  initialRules,
  initialScope,
  pageId,
  spaceId,
}: IProps) => {
  const t = useTranslations('pages.agentRules');
  const [isPending, startTransition] = useTransition();
  const { rules, scope, setRules, setScope } = usePagesAgentRulesPanelState(initialRules, initialScope);
  const rulesId = useId();
  const scopeId = useId();
  const canChangeScope = canManageAgentRules && scope !== AGENT_RULES_SCOPE.space;
  const canWrite = canEdit && (scope !== AGENT_RULES_SCOPE.space || canManageAgentRules);

  const save = (): void => {
    startTransition(async () => {
      const result = await callAction(() =>
        setPageAgentRulesAction({
          agentRules: rules,
          ...(rules.trim().length === 0 ? {} : { agentRulesScope: scope }),
          pageId,
          spaceId,
        }),
      );
      if (
        !isActionSuccess<{ readonly agentRules?: null | string; readonly agentRulesScope?: AgentRulesScope | null }>(
          result,
        )
      ) {
        toast.error(t('error'));
        return;
      }
      setRules(result.data.agentRules ?? '');
      setScope(result.data.agentRulesScope ?? AGENT_RULES_SCOPE.section);
      toast.success(t('saved'));
    });
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          aria-label={t('title')}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex min-h-11 min-w-11 items-center justify-center transition-colors focus-visible:ring-2 focus-visible:outline-none"
          type="button"
        >
          <ScrollText aria-hidden="true" className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] space-y-3">
        <PopoverHeader>
          <PopoverTitle>{t('title')}</PopoverTitle>
        </PopoverHeader>
        <p className="text-muted-foreground text-sm">{t('help')}</p>
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor={scopeId}>
            {t('scopeLabel')}
          </label>
          <select
            className="border-input bg-background min-h-11 w-full border px-2 text-sm"
            disabled={!canWrite || isPending}
            id={scopeId}
            onChange={(event) => {
              if (event.target.value === AGENT_RULES_SCOPE.space && !canManageAgentRules) return;
              setScope(
                event.target.value === AGENT_RULES_SCOPE.space ? AGENT_RULES_SCOPE.space : AGENT_RULES_SCOPE.section,
              );
            }}
            value={scope}
          >
            <option value={AGENT_RULES_SCOPE.section}>{t('scopeSection')}</option>
            {(canChangeScope || scope === AGENT_RULES_SCOPE.space) && (
              <option value={AGENT_RULES_SCOPE.space}>{t('scopeSpace')}</option>
            )}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor={rulesId}>
            {t('label')}
          </label>
          <textarea
            className="border-input bg-background min-h-32 w-full border p-2 text-sm"
            disabled={!canWrite || isPending}
            id={rulesId}
            maxLength={AGENT_RULES_MAX_LENGTH}
            onChange={(event) => setRules(event.target.value)}
            placeholder={t('placeholder')}
            value={rules}
          />
          <p className="text-muted-foreground text-xs">
            {t('count', { count: rules.length, max: AGENT_RULES_MAX_LENGTH })}
          </p>
        </div>
        {canWrite && (
          <div className="flex justify-end">
            <Button className="min-h-11" disabled={isPending} onClick={save} size="sm" type="button">
              {isPending ? t('saving') : t('save')}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
