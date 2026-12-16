import { DASHBOARD_SKELETON_SIDEBAR_ITEM_COUNT } from '../constants/portal.constants';
import { SIDEBAR_EXPANDED_WIDTH } from '../constants/sidebar.constants';
import { PortalContentSkeleton } from './portal.content.skeleton';

export const PortalSkeleton = () => {
  const sidebarItems = Array.from({ length: DASHBOARD_SKELETON_SIDEBAR_ITEM_COUNT }, (_, index) => ({
    id: `sidebar-${index}`,
  }));

  return (
    <div className="bg-background flex h-screen">
      <div
        className={`${SIDEBAR_EXPANDED_WIDTH} border-sidebar-border bg-sidebar hidden border-r lg:block`}
        style={{ width: 'var(--sidebar-width, 15rem)' }}
      >
        <div className="border-sidebar-border border-b p-4">
          <div className="bg-muted h-16 w-full animate-pulse" />
        </div>
        <div className="space-y-2 p-2">
          {sidebarItems.map((item) => (
            <div className="bg-muted h-10 w-full animate-pulse rounded-none" key={item.id} />
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col">
        <div className="border-sidebar-border bg-background h-14 border-b" />
        <div className="flex-1 overflow-y-auto">
          <PortalContentSkeleton />
        </div>
      </div>
    </div>
  );
};
