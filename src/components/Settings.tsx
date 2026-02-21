import { motion, AnimatePresence } from "motion/react";
import { Users, Package, Hash, ChevronRight, Menu, X, Download, Upload, ArrowLeft } from "lucide-react";
import { useState, useRef, ChangeEvent } from "react";
import { CustomersManager } from "./settings/CustomersManager";
import { MaterialsManager } from "./settings/MaterialsManager";
import { MaterialNumbersManager } from "./settings/MaterialNumbersManager";
import { clsx } from "clsx";

export function Settings() {
  const [activeView, setActiveView] = useState<"customers" | "materials" | "material-numbers">("customers");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const settingsItems = [
    { id: "customers", label: "Zákazníci", icon: Users, color: "text-blue-600", bgColor: "bg-blue-50" },
    { id: "materials", label: "Suroviny", icon: Package, color: "text-emerald-600", bgColor: "bg-emerald-50" },
    { id: "material-numbers", label: "Správa produktů", icon: Hash, color: "text-purple-600", bgColor: "bg-purple-50" },
  ];

  const handleExport = () => {
    const data = {
      app_customers: localStorage.getItem("app_customers"),
      app_materials: localStorage.getItem("app_materials"),
      app_material_numbers: localStorage.getItem("app_material_numbers"),
      current_excel_data: localStorage.getItem("current_excel_data"),
      app_material_stock: localStorage.getItem("app_material_stock"),
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `app-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);
        
        if (confirm("Opravdu chcete přepsat všechna data ze zálohy? Tato akce je nevratná.")) {
          Object.keys(data).forEach(key => {
            if (data[key]) {
              localStorage.setItem(key, data[key]);
            }
          });
          window.location.reload();
        }
      } catch (error) {
        alert("Chyba při importu dat. Soubor je poškozený nebo má nesprávný formát.");
        console.error(error);
      }
    };
    reader.readAsText(file);
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="flex h-full bg-slate-50 overflow-hidden relative">
      {/* Settings Sidebar */}
      <motion.aside
        initial={false}
        animate={{ 
          width: isSidebarOpen ? 280 : 0,
          opacity: isSidebarOpen ? 1 : 0
        }}
        className={clsx(
          "bg-white border-r border-slate-200 flex flex-col h-full z-20 absolute md:relative",
          !isSidebarOpen && "pointer-events-none"
        )}
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <button
               onClick={() => window.location.reload()} // Simple way to reset state, or pass a prop to go back
               className="p-1 hover:bg-slate-100 rounded text-slate-500"
               title="Zpět na hlavní stránku"
             >
               <ArrowLeft size={20} />
             </button>
             <h2 className="font-bold text-slate-900 text-lg">Nastavení</h2>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden p-1 hover:bg-slate-100 rounded"
          >
            <X size={20} />
          </button>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {settingsItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id as any)}
                className={clsx(
                  "w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group",
                  isActive 
                    ? "bg-slate-900 text-white shadow-md" 
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                <div className="flex items-center gap-3">
                  <div className={clsx(
                    "p-2 rounded-lg transition-colors",
                    isActive ? "bg-slate-800" : item.bgColor,
                    !isActive && item.color
                  )}>
                    <Icon size={18} />
                  </div>
                  <span className="font-medium text-sm">{item.label}</span>
                </div>
                {isActive && <ChevronRight size={16} className="text-slate-400" />}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2">
          <button
            onClick={handleExport}
            className="w-full flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors"
          >
            <Download size={16} />
            Uložit data (JSON)
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors"
          >
            <Upload size={16} />
            Nahrát data (JSON)
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImport}
            accept=".json"
            className="hidden"
          />
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Header with toggle */}
        <header className="h-16 border-b border-slate-200 bg-white flex items-center px-6 gap-4 shrink-0">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
            title={isSidebarOpen ? "Skrýt menu" : "Zobrazit menu"}
          >
            <Menu size={20} />
          </button>
          
          <div className="flex items-center gap-2 text-sm font-medium text-slate-400">
            <span>Nastavení</span>
            <ChevronRight size={14} />
            <span className="text-slate-900">
              {settingsItems.find(i => i.id === activeView)?.label}
            </span>
          </div>
        </header>

        {/* Content Scroll Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-4xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeView}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {activeView === "customers" && (
                  <CustomersManager onBack={() => {}} />
                )}
                {activeView === "materials" && (
                  <MaterialsManager onBack={() => {}} />
                )}
                {activeView === "material-numbers" && (
                  <MaterialNumbersManager onBack={() => {}} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
