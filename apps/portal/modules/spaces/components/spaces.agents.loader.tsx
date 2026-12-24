import { getSpaceAgentContext, getSpaceAgentGuideOptions } from '../server/queries/spaces.agents.queries';
import { SpacesAgentsSection } from './spaces.agents.section';

interface IProps {
  readonly spaceId: string;
}

export const SpacesAgentsLoader = async ({ spaceId }: IProps) => {
  const [context, guides] = await Promise.all([getSpaceAgentContext(spaceId), getSpaceAgentGuideOptions(spaceId)]);
  if (context.isFail()) throw context.getError();
  if (guides.isFail()) throw guides.getError();

  return <SpacesAgentsSection context={context.getValue()} guides={guides.getValue()} spaceId={spaceId} />;
};
