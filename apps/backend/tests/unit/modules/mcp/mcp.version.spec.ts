import { describe, expect, it } from 'bun:test';
import rootPackage from '../../../../../../package.json';
import portalPackage from '../../../../../portal/package.json';
import backendPackage from '../../../../package.json';
import { MCP_SERVER_INFO } from '../../../../src/modules/mcp/constants/mcp.constants';

describe('release version', () => {
  it('is the one version of the project, in both apps and in what the MCP server announces', () => {
    expect([backendPackage.version, portalPackage.version, MCP_SERVER_INFO.version]).toEqual([
      rootPackage.version,
      rootPackage.version,
      rootPackage.version,
    ]);
  });
});
