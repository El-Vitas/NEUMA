import { useTranslations } from 'next-intl';
import type { AgentGuideOption } from '@/shared/types/agent-guides.types';
import type { SpaceAgentContext } from '../types/spaces.types';
import { SpacesAgentsForm } from './spaces.agents.form';

interface IProps {
  readonly context: SpaceAgentContext;
  readonly guides: readonly AgentGuideOption[];
  readonly spaceId: string;
}

export const SpacesAgentsSection = ({ context, guides, spaceId }: IProps) => {
  const t = useTranslations('spaces.agents');

  return (
    <section aria-labelledby="space-agents-title" className="max-w-prose space-y-4 border-t pt-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold" id="space-agents-title">
          {t('title')}
        </h2>
        <p className="text-muted-foreground text-sm">{t('help')}</p>
      </div>
      <SpacesAgentsForm context={context} guides={guides} key={spaceId} spaceId={spaceId} />
    </section>
  );
};
