import { motion } from "motion/react";
import { Home, Upload, Menu, X, Settings } from "lucide-react";
import { useState } from "react";
import { clsx } from "clsx";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const menuItems = [
    { id: "dashboard", label: "Hlavní stránka", icon: Home },
    { id: "order-processing", label: "Zpracování objednávek", icon: Upload },
    { id: "settings", label: "Nastavení", icon: Settings },
  ];

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-md md:hidden hover:bg-gray-50"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <motion.div
        initial={false}
        animate={{ 
          width: activeTab === "settings" ? 0 : (isCollapsed ? 80 : 256),
          x: isOpen ? 0 : (typeof window !== 'undefined' && window.innerWidth < 768 ? -256 : 0),
          opacity: activeTab === "settings" ? 0 : 1
        }}
        className={clsx(
          "fixed top-0 left-0 h-full bg-slate-900 text-white z-40 shadow-xl transition-all duration-300 ease-in-out md:static md:h-screen flex flex-col",
          !isOpen && "-translate-x-full md:translate-x-0",
          activeTab === "settings" && "overflow-hidden pointer-events-none"
        )}
      >
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          {!isCollapsed && (
            <h1 className="text-xl font-bold flex items-center gap-2 overflow-hidden whitespace-nowrap">
              <span className="text-blue-500">App</span>Objednávky
            </h1>
          )}
          <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden md:block p-1 hover:bg-slate-800 rounded text-slate-400"
          >
            <Menu size={20} />
          </button>
        </div>

        <nav className="p-4 space-y-2 flex-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsOpen(false);
                }}
                className={clsx(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors overflow-hidden",
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white",
                  isCollapsed && "justify-center px-0"
                )}
                title={isCollapsed ? item.label : ""}
              >
                <Icon size={20} className="shrink-0" />
                {!isCollapsed && <span className="font-medium whitespace-nowrap">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className={clsx(
            "text-xs text-slate-500 text-center transition-opacity duration-300",
            isCollapsed ? "opacity-0" : "opacity-100"
          )}>
            v1.0.0 &copy; 2026
          </div>
        </div>
      </motion.div>
    </>
  );
}
