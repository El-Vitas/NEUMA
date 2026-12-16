import { DASHBOARD_SKELETON_QUICK_ACTION_COUNT, DASHBOARD_STAT_WIDGET_COUNT } from '../constants/portal.constants';

export const PortalContentSkeleton = () => {
  const quickActions = Array.from({ length: DASHBOARD_SKELETON_QUICK_ACTION_COUNT }, (_, index) => ({
    id: `quick-action-${index}`,
  }));
  const statCards = Array.from({ length: DASHBOARD_STAT_WIDGET_COUNT }, (_, index) => ({ id: `stat-${index}` }));

  return (
    <div className="space-y-6 p-6">
      <div className="bg-muted h-8 w-48 animate-pulse" />
      <div className="flex flex-wrap items-center gap-2">
        {quickActions.map((item) => (
          <div className="bg-muted h-10 w-36 animate-pulse" key={item.id} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((item) => (
          <div className="border-border bg-card h-24 animate-pulse border p-6" key={item.id} />
        ))}
      </div>
      <div className="border-border bg-card h-64 animate-pulse border" />
    </div>
  );
};
