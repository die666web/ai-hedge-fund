import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { BarChart3, FileText, PanelBottom, PanelLeft, PanelRight, Settings } from 'lucide-react';

export type NavItem = 'flows' | 'market' | 'settings';

interface TopBarProps {
  activeNav: NavItem | null;
  isLeftCollapsed: boolean;
  isRightCollapsed: boolean;
  isBottomCollapsed: boolean;
  onNavClick: (item: NavItem) => void;
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onToggleBottom: () => void;
}

const navItems: { id: NavItem; icon: typeof FileText; label: string }[] = [
  { id: 'flows', icon: FileText, label: 'Flows' },
  { id: 'market', icon: BarChart3, label: 'Market' },
  { id: 'settings', icon: Settings, label: 'Settings' },
];

export function TopBar({
  activeNav,
  isLeftCollapsed,
  isRightCollapsed,
  isBottomCollapsed,
  onNavClick,
  onToggleLeft,
  onToggleRight,
  onToggleBottom,
}: TopBarProps) {
  return (
    <div className="h-10 bg-panel border-b flex items-center justify-between px-2 flex-shrink-0 z-40">
      {/* Left: Nav items */}
      <div className="flex items-center gap-0.5">
        {navItems.map(({ id, icon: Icon, label }) => (
          <Button
            key={id}
            variant="ghost"
            size="sm"
            onClick={() => onNavClick(id)}
            className={cn(
              'h-7 px-2.5 gap-1.5 text-xs font-medium rounded-md transition-colors',
              activeNav === id
                ? 'text-primary bg-accent'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
            )}
          >
            <Icon size={14} />
            <span>{label}</span>
          </Button>
        ))}
      </div>

      {/* Right: Panel toggles */}
      <div className="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleLeft}
          className={cn(
            'h-7 w-7 p-0 text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors',
            !isLeftCollapsed && 'text-foreground bg-accent/30'
          )}
          title="Toggle Left Side Bar (⌘B)"
        >
          <PanelLeft size={15} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleBottom}
          className={cn(
            'h-7 w-7 p-0 text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors',
            !isBottomCollapsed && 'text-foreground bg-accent/30'
          )}
          title="Toggle Bottom Panel (⌘J)"
        >
          <PanelBottom size={15} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleRight}
          className={cn(
            'h-7 w-7 p-0 text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors',
            !isRightCollapsed && 'text-foreground bg-accent/30'
          )}
          title="Toggle Right Side Bar (⌘I)"
        >
          <PanelRight size={15} />
        </Button>
      </div>
    </div>
  );
} 