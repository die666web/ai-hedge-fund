import { BottomPanel } from '@/components/panels/bottom/bottom-panel';
import { LeftSidebar } from '@/components/panels/left/left-sidebar';
import { RightSidebar } from '@/components/panels/right/right-sidebar';
import { TabBar } from '@/components/tabs/tab-bar';
import { TabContent } from '@/components/tabs/tab-content';
import { SidebarProvider } from '@/components/ui/sidebar';
import { FlowProvider, useFlowContext } from '@/contexts/flow-context';
import { LayoutProvider, useLayoutContext } from '@/contexts/layout-context';
import { TabsProvider, useTabsContext } from '@/contexts/tabs-context';
import { useLayoutKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { cn } from '@/lib/utils';
import { SidebarStorageService } from '@/services/sidebar-storage';
import { TabService } from '@/services/tab-service';
import { ReactFlowProvider } from '@xyflow/react';
import { ReactNode, useCallback, useEffect, useState } from 'react';
import { NavItem, TopBar } from './layout/top-bar';

// Create a LayoutContent component to access the FlowContext, TabsContext, and LayoutContext
function LayoutContent({ children }: { children: ReactNode }) {
  const { reactFlowInstance } = useFlowContext();
  const { openTab } = useTabsContext();
  const { isBottomCollapsed, expandBottomPanel, collapseBottomPanel, toggleBottomPanel } = useLayoutContext();

  // Track which nav item is "active" (only 'flows' toggles the sidebar)
  const [activeNav, setActiveNav] = useState<NavItem | null>(() => {
    const savedLeft = SidebarStorageService.loadLeftSidebarState(false);
    return savedLeft ? null : 'flows';
  });

  const isLeftCollapsed = activeNav !== 'flows';

  const [isRightCollapsed, setIsRightCollapsed] = useState(() =>
    SidebarStorageService.loadRightSidebarState(false)
  );

  // Track actual sidebar widths for dynamic positioning
  const [leftSidebarWidth, setLeftSidebarWidth] = useState(280);
  const [rightSidebarWidth, setRightSidebarWidth] = useState(280);
  const [bottomPanelHeight, setBottomPanelHeight] = useState(300);

  const handleSettingsClick = useCallback(() => {
    const tabData = TabService.createSettingsTab();
    openTab(tabData);
  }, [openTab]);

  const handleMarketClick = useCallback(() => {
    const tabData = TabService.createMarketTab();
    openTab(tabData);
  }, [openTab]);

  const handleNavClick = useCallback((item: NavItem) => {
    if (item === 'market') {
      handleMarketClick();
      return;
    }
    if (item === 'settings') {
      handleSettingsClick();
      return;
    }
    // 'flows' — toggle the sidebar
    setActiveNav(prev => prev === item ? null : item);
  }, [handleMarketClick, handleSettingsClick]);

  // Add keyboard shortcuts for toggling sidebars and fit view
  useLayoutKeyboardShortcuts(
    () => setIsRightCollapsed(!isRightCollapsed), // Cmd+I for right sidebar
    () => setActiveNav(prev => prev === 'flows' ? null : 'flows'), // Cmd+B for left sidebar
    () => reactFlowInstance.fitView({ padding: 0.1, duration: 500 }), // Cmd+O for fit view
    undefined, // undo
    undefined, // redo
    toggleBottomPanel, // Cmd+J for bottom panel
    handleSettingsClick, // Shift+Cmd+J for settings
  );

  // Save sidebar states whenever they change
  useEffect(() => {
    SidebarStorageService.saveLeftSidebarState(isLeftCollapsed);
  }, [isLeftCollapsed]);

  useEffect(() => {
    SidebarStorageService.saveRightSidebarState(isRightCollapsed);
  }, [isRightCollapsed]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-background">
      {/* Top Navbar — full width */}
      <TopBar
        activeNav={activeNav}
        isLeftCollapsed={isLeftCollapsed}
        isRightCollapsed={isRightCollapsed}
        isBottomCollapsed={isBottomCollapsed}
        onNavClick={handleNavClick}
        onToggleLeft={() => setActiveNav(prev => prev === 'flows' ? null : 'flows')}
        onToggleRight={() => setIsRightCollapsed(!isRightCollapsed)}
        onToggleBottom={toggleBottomPanel}
      />

      {/* Everything below the navbar */}
      <div className="flex-1 relative overflow-hidden">
        {/* Tab Bar */}
        <div
          className="absolute top-0 z-10 transition-all duration-200"
          style={{
            left: !isLeftCollapsed ? `${leftSidebarWidth}px` : '0px',
            right: !isRightCollapsed ? `${rightSidebarWidth}px` : '0px',
          }}
        >
          <TabBar />
        </div>

        {/* Main content area */}
        <main
          className="absolute inset-0 overflow-hidden"
          style={{
            left: !isLeftCollapsed ? `${leftSidebarWidth}px` : '0px',
            right: !isRightCollapsed ? `${rightSidebarWidth}px` : '0px',
            top: '40px',
            bottom: !isBottomCollapsed ? `${bottomPanelHeight}px` : '0px',
          }}
        >
          <TabContent className="h-full w-full" />
        </main>

        {/* Left sidebar (flows) */}
        <div className={cn(
          "absolute top-0 left-0 z-30 h-full transition-transform",
          isLeftCollapsed && "transform -translate-x-full opacity-0"
        )}>
          <LeftSidebar
            isCollapsed={isLeftCollapsed}
            onCollapse={() => setActiveNav(null)}
            onExpand={() => setActiveNav('flows')}
            onWidthChange={setLeftSidebarWidth}
          />
        </div>

        {/* Right sidebar (components) */}
        <div className={cn(
          "absolute top-0 right-0 z-30 h-full transition-transform",
          isRightCollapsed && "transform translate-x-full opacity-0"
        )}>
          <RightSidebar
            isCollapsed={isRightCollapsed}
            onCollapse={() => setIsRightCollapsed(true)}
            onExpand={() => setIsRightCollapsed(false)}
            onWidthChange={setRightSidebarWidth}
          />
        </div>

        {/* Bottom panel */}
        <div
          className={cn(
            "absolute bottom-0 z-20 transition-transform",
            isBottomCollapsed && "transform translate-y-full opacity-0"
          )}
          style={{
            left: !isLeftCollapsed ? `${leftSidebarWidth}px` : '0px',
            right: !isRightCollapsed ? `${rightSidebarWidth}px` : '0px',
          }}
        >
          <BottomPanel
            isCollapsed={isBottomCollapsed}
            onCollapse={collapseBottomPanel}
            onExpand={expandBottomPanel}
            onToggleCollapse={toggleBottomPanel}
            onHeightChange={setBottomPanelHeight}
          />
        </div>
      </div>
    </div>
  );
}

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <SidebarProvider defaultOpen={true}>
      <ReactFlowProvider>
        <FlowProvider>
          <TabsProvider>
            <LayoutProvider>
              <LayoutContent>{children}</LayoutContent>
            </LayoutProvider>
          </TabsProvider>
        </FlowProvider>
      </ReactFlowProvider>
    </SidebarProvider>
  );
}