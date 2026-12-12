import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@/auth/useAuth";
import { getAuthorizedWorkstations } from "./workstations";
import { Command, Search, LogOut, ArrowRight, Home } from "lucide-react";
import { cn } from "@/lib/cn";

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const authorizedWs = getAuthorizedWorkstations(user?.role);

  // Standard commands
  const allCommands = [
    ...authorizedWs.map((ws) => ({
      id: ws.id,
      name: `Open ${ws.name}`,
      category: "Workstations",
      icon: ws.icon,
      action: () => {
        navigate(ws.path);
        onClose();
      },
    })),
    {
      id: "public_narrative",
      name: "Return to Public Biological Narrative",
      category: "Navigation",
      icon: Home,
      action: () => {
        navigate("/");
        onClose();
      },
    },
    {
      id: "logout",
      name: "Logout of Life Link OS",
      category: "Session",
      icon: LogOut,
      action: async () => {
        await logout();
        navigate("/login");
        onClose();
      },
    },
  ];

  const filteredCommands = allCommands.filter((c) =>
    c.name.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Keyboard navigation inside command palette
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredCommands.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % Math.max(1, filteredCommands.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        filteredCommands[selectedIndex]!.action();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-quartz/80 backdrop-blur-xs select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-chamber border border-structural-line rounded-lg shadow-2xl overflow-hidden font-mono text-xs text-primary-text space-y-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-structural-line bg-quartz/60">
          <Search className="w-4 h-4 text-secondary-text shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search workstations..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            aria-label="Search command palette"
            className="w-full bg-transparent text-primary-text placeholder:text-secondary-text/50 focus:outline-none text-xs"
          />
          <kbd className="px-1.5 py-0.5 text-[10px] rounded bg-chamber border border-structural-line text-secondary-text">
            ESC
          </kbd>
        </div>

        {/* Command List */}
        <div className="max-h-72 overflow-y-auto p-2 space-y-1">
          {filteredCommands.length === 0 ? (
            <div className="p-6 text-center text-secondary-text">
              No matching commands found.
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              const Icon = cmd.icon;

              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => cmd.action()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2.5 rounded text-left transition-colors cursor-pointer min-h-[40px]",
                    isSelected
                      ? "bg-arterial-crimson/15 text-primary-text border border-arterial-crimson/40"
                      : "text-secondary-text hover:text-primary-text border border-transparent"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={cn("w-4 h-4", isSelected ? "text-arterial-crimson" : "text-secondary-text")} />
                    <span className="font-semibold text-xs text-primary-text">{cmd.name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-secondary-text">
                    <span>{cmd.category}</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="px-4 py-2 border-t border-structural-line bg-quartz/40 flex items-center justify-between text-[10px] text-secondary-text">
          <div className="flex items-center gap-3">
            <span>↑↓ to navigate</span>
            <span>↵ to execute</span>
          </div>
          <div className="flex items-center gap-1">
            <Command className="w-3 h-3" />
            <span>Deterministic Navigation</span>
          </div>
        </div>
      </div>
    </div>
  );
}
