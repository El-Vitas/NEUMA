import { useLocale, useTranslations } from 'next-intl';
import { TableCell, TableRow } from '@/shared/components/ui/table';
import { formatDate } from '@/shared/utils/formatters';
import { ACCESS_TOKEN_PREFIX_ELLIPSIS } from '../constants/access-tokens.constants';
import { revokeWorkspaceAccessTokenAction } from '../server/actions/access-tokens.actions';
import type { WorkspaceAccessToken } from '../types/access-tokens.types';
import { AccessTokensRevokeDialog } from './access-tokens.revoke.dialog';
import { AccessTokensSummary } from './access-tokens.summary';

interface IProps {
  readonly token: WorkspaceAccessToken;
}

export const AccessTokensWorkspaceRow = ({ token }: IProps) => {
  const t = useTranslations('accessTokens');
  const locale = useLocale();

  return (
    <TableRow>
      <TableCell className="min-w-40 px-4 py-3 align-top whitespace-normal">
        <span className="text-foreground block font-medium">{token.name}</span>
        <span className="text-muted-foreground block font-mono text-xs">
          {token.displayPrefix}
          {ACCESS_TOKEN_PREFIX_ELLIPSIS}
        </span>
        <span className="text-muted-foreground mt-1 block text-sm">
          {t('workspace.ownedBy', { name: token.owner.name })}
        </span>
      </TableCell>
      <TableCell className="min-w-56 px-4 py-3 align-top whitespace-normal">
        <AccessTokensSummary token={token} />
      </TableCell>
      <TableCell className="min-w-24 px-4 py-3 align-top whitespace-normal">
        {token.lastUsedAt === null ? t('neverUsed') : formatDate(token.lastUsedAt, { includeTime: false, locale })}
      </TableCell>
      <TableCell className="min-w-24 px-4 py-3 align-top whitespace-normal">
        {token.expiresAt === null ? t('noExpiry') : formatDate(token.expiresAt, { includeTime: false, locale })}
      </TableCell>
      <TableCell className="px-4 py-3 align-top">
        <AccessTokensRevokeDialog revoke={revokeWorkspaceAccessTokenAction} tokenId={token.id} tokenName={token.name} />
      </TableCell>
    </TableRow>
  );
};
