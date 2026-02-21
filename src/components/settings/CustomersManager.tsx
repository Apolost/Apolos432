import { useState, useEffect } from "react";
import { ArrowLeft, Plus, Trash2, Edit2, Save, X, Settings } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface Customer {
  id: string;
  name: string;
  lines?: string[];
}

interface CustomersManagerProps {
  onBack: () => void;
}

export function CustomersManager({ onBack }: CustomersManagerProps) {
  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem("app_customers");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.length > 0) return parsed;
    }
    // Default customers
    return [
      { id: crypto.randomUUID(), name: "Ahold", lines: [] },
      { id: crypto.randomUUID(), name: "Billa", lines: [] },
      { id: crypto.randomUUID(), name: "Tesco", lines: [] },
      { id: crypto.randomUUID(), name: "Lidl", lines: [] },
      { id: crypto.randomUUID(), name: "Kaufland", lines: [] },
      { id: crypto.randomUUID(), name: "Rohlík", lines: [] },
      { id: crypto.randomUUID(), name: "Jednota", lines: [] },
    ];
  });
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  
  // Lines management state
  const [selectedCustomerForLines, setSelectedCustomerForLines] = useState<Customer | null>(null);
  const [newLineNumber, setNewLineNumber] = useState("");

  useEffect(() => {
    localStorage.setItem("app_customers", JSON.stringify(customers));
  }, [customers]);

  const handleAdd = () => {
    if (!newName.trim()) return;
    const newCustomer: Customer = {
      id: crypto.randomUUID(),
      name: newName.trim(),
      lines: []
    };
    setCustomers([...customers, newCustomer]);
    setNewName("");
  };

  const handleDelete = (id: string) => {
    if (confirm("Opravdu chcete smazat tohoto zákazníka?")) {
      setCustomers(customers.filter((c) => c.id !== id));
    }
  };

  const startEdit = (customer: Customer) => {
    setEditingId(customer.id);
    setEditName(customer.name);
  };

  const saveEdit = () => {
    if (!editName.trim()) return;
    setCustomers(
      customers.map((c) => (c.id === editingId ? { ...c, name: editName.trim() } : c))
    );
    setEditingId(null);
    setEditName("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
  };

  const openLinesModal = (customer: Customer) => {
    setSelectedCustomerForLines(customer);
    setNewLineNumber("");
  };

  const addLine = () => {
    if (!selectedCustomerForLines || !newLineNumber.trim()) return;
    
    const updatedCustomers = customers.map(c => {
      if (c.id === selectedCustomerForLines.id) {
        const currentLines = c.lines || [];
        if (currentLines.includes(newLineNumber.trim())) return c;
        return { ...c, lines: [...currentLines, newLineNumber.trim()].sort() };
      }
      return c;
    });
    
    setCustomers(updatedCustomers);
    // Update the selected customer reference to reflect changes immediately in modal
    const updatedCustomer = updatedCustomers.find(c => c.id === selectedCustomerForLines.id);
    if (updatedCustomer) setSelectedCustomerForLines(updatedCustomer);
    
    setNewLineNumber("");
  };

  const removeLine = (lineToRemove: string) => {
    if (!selectedCustomerForLines) return;

    const updatedCustomers = customers.map(c => {
      if (c.id === selectedCustomerForLines.id) {
        return { ...c, lines: (c.lines || []).filter(l => l !== lineToRemove) };
      }
      return c;
    });

    setCustomers(updatedCustomers);
    const updatedCustomer = updatedCustomers.find(c => c.id === selectedCustomerForLines.id);
    if (updatedCustomer) setSelectedCustomerForLines(updatedCustomer);
  };

  return (
    <div className="space-y-6">
      {/* Add New Customer */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Přidat nového zákazníka
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Název zákazníka"
            className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <button
            onClick={handleAdd}
            disabled={!newName.trim()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium transition-colors"
          >
            <Plus size={20} />
            <span className="hidden sm:inline">Uložit</span>
          </button>
        </div>
      </div>

      {/* Customer List */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <h3 className="font-semibold text-slate-900">Seznam zákazníků</h3>
          <span className="text-sm text-slate-500">
            Celkem: {customers.length}
          </span>
        </div>
        
        <ul className="divide-y divide-slate-100">
          <AnimatePresence initial={false}>
            {customers.map((customer) => (
              <motion.li
                key={customer.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                {editingId === customer.id ? (
                  <div className="flex-1 flex gap-2 items-center">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-blue-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEdit();
                        if (e.key === "Escape") cancelEdit();
                      }}
                    />
                    <button
                      onClick={saveEdit}
                      className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                      title="Uložit"
                    >
                      <Save size={18} />
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg"
                      title="Zrušit"
                    >
                      <X size={18} />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="font-medium text-slate-700">
                      {customer.name}
                    </span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => openLinesModal(customer)}
                        className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors flex items-center gap-1"
                        title="Spravovat linky"
                      >
                        <Settings size={18} />
                        <span className="text-xs font-medium hidden sm:inline">Linky</span>
                      </button>
                      <button
                        onClick={() => startEdit(customer)}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Upravit"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(customer.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Smazat"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
          
          {customers.length === 0 && (
            <li className="px-6 py-8 text-center text-slate-500">
              Seznam je prázdný. Přidejte prvního zákazníka.
            </li>
          )}
        </ul>
      </div>
      {/* Lines Management Modal */}
      <AnimatePresence>
        {selectedCustomerForLines && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div>
                  <h3 className="font-bold text-slate-900">Linky zákazníka</h3>
                  <p className="text-sm text-slate-500">{selectedCustomerForLines.name}</p>
                </div>
                <button 
                  onClick={() => setSelectedCustomerForLines(null)} 
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto">
                <div className="flex gap-2 mb-6">
                  <input
                    type="text"
                    value={newLineNumber}
                    onChange={(e) => setNewLineNumber(e.target.value)}
                    placeholder="Číslo linky (např. 001)"
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                    onKeyDown={(e) => e.key === "Enter" && addLine()}
                  />
                  <button
                    onClick={addLine}
                    disabled={!newLineNumber.trim()}
                    className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
                  >
                    Přidat
                  </button>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-slate-700 mb-3">Seznam linek</h4>
                  {!selectedCustomerForLines.lines || selectedCustomerForLines.lines.length === 0 ? (
                    <p className="text-sm text-slate-400 italic text-center py-4 border border-dashed border-slate-200 rounded-lg">
                      Žádné linky nejsou definovány.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {selectedCustomerForLines.lines.map((line) => (
                        <div key={line} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                          <span className="font-mono font-medium text-slate-700">{line}</span>
                          <button
                            onClick={() => removeLine(line)}
                            className="text-slate-400 hover:text-red-500 transition-colors"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                  onClick={() => setSelectedCustomerForLines(null)}
                  className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                >
                  Zavřít
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
