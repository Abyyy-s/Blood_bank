import { useState, useEffect, useCallback } from "react";
import { TopBar } from "./TopBar";
import { TelemetryRail } from "./TelemetryRail";
import { WorkspaceNavigation } from "./WorkspaceNavigation";
import { WorkspaceViewport } from "./WorkspaceViewport";
import { CommandPalette } from "./CommandPalette";

export function ClinicalOsShell() {
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Global Ctrl+K / Cmd+K listener
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      setIsCommandPaletteOpen((prev) => !prev);
    } else if (e.key === "Escape" && isCommandPaletteOpen) {
      e.preventDefault();
      setIsCommandPaletteOpen(false);
    }
  }, [isCommandPaletteOpen]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="workspace min-h-screen bg-quartz text-primary-text flex flex-col selection:bg-arterial-crimson selection:text-white">
      {/* Top Application Bar */}
      <TopBar
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        isMobileNavOpen={isMobileNavOpen}
        onToggleMobileNav={() => setIsMobileNavOpen((prev) => !prev)}
      />

      {/* Main Body Shell */}
      <div className="flex-1 flex overflow-hidden">
        {/* Workstation Navigation (Desktop Sidebar) */}
        <div className="station-menu hidden md:flex shrink-0 flex-col">
          <WorkspaceNavigation className="w-full" />
          <TelemetryRail />
        </div>

        {/* Mobile Navigation Drawer Overlay */}
        {isMobileNavOpen && (
          <div
            className="md:hidden fixed overflow-y-auto inset-0 top-16 z-40 bg-quartz/95 backdrop-blur-none p-4 flex flex-col space-y-4"
            onClick={() => setIsMobileNavOpen(false)}
          >
            <div onClick={(e) => e.stopPropagation()} className="space-y-4">
              <WorkspaceNavigation onNavigate={() => setIsMobileNavOpen(false)} className="border border-structural-line rounded-lg" />
              <TelemetryRail />
            </div>
          </div>
        )}

        {/* Central Workspace Viewport */}
        <WorkspaceViewport />
      </div>

      {/* Global Command Palette Modal */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </div>
  );
}
