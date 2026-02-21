import { useState, useEffect } from "react";
import { ArrowLeft, Plus, Trash2, Edit2, Save, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface Material {
  id: string;
  name: string;
  palletWeight?: number;
  cratesPerPallet?: number;
}

interface MaterialsManagerProps {
  onBack: () => void;
}

export function MaterialsManager({ onBack }: MaterialsManagerProps) {
  const [materials, setMaterials] = useState<Material[]>(() => {
    const saved = localStorage.getItem("app_materials");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.length > 0) return parsed;
    }
    // Default materials
    return [
      { id: crypto.randomUUID(), name: "Řízky" },
      { id: crypto.randomUUID(), name: "Strips" },
      { id: crypto.randomUUID(), name: "Prsa" },
      { id: crypto.randomUUID(), name: "Hřbet přední" },
      { id: crypto.randomUUID(), name: "Stehna" },
      { id: crypto.randomUUID(), name: "Čtvrtky" },
      { id: crypto.randomUUID(), name: "Horní stehna" },
      { id: crypto.randomUUID(), name: "Spodní stehna" },
      { id: crypto.randomUUID(), name: "Křídla" },
      { id: crypto.randomUUID(), name: "Steak" },
      { id: crypto.randomUUID(), name: "Játra" },
      { id: crypto.randomUUID(), name: "Žaludky" },
      { id: crypto.randomUUID(), name: "Srdce" },
      { id: crypto.randomUUID(), name: "Krky" },
    ];
  });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPalletWeight, setNewPalletWeight] = useState("");
  const [newCratesPerPallet, setNewCratesPerPallet] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPalletWeight, setEditPalletWeight] = useState("");
  const [editCratesPerPallet, setEditCratesPerPallet] = useState("");

  useEffect(() => {
    localStorage.setItem("app_materials", JSON.stringify(materials));
  }, [materials]);

  const handleAdd = () => {
    if (!newName.trim()) return;
    const newMaterial: Material = {
      id: crypto.randomUUID(),
      name: newName.trim(),
      palletWeight: newPalletWeight ? parseFloat(newPalletWeight) : undefined,
      cratesPerPallet: newCratesPerPallet ? parseInt(newCratesPerPallet) : undefined,
    };
    setMaterials([...materials, newMaterial]);
    setNewName("");
    setNewPalletWeight("");
    setNewCratesPerPallet("");
    setIsFormOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm("Opravdu chcete smazat tuto surovinu?")) {
      setMaterials(materials.filter((m) => m.id !== id));
    }
  };

  const startEdit = (material: Material) => {
    setEditingId(material.id);
    setEditName(material.name);
    setEditPalletWeight(material.palletWeight?.toString() || "");
    setEditCratesPerPallet(material.cratesPerPallet?.toString() || "");
  };

  const saveEdit = () => {
    if (!editName.trim()) return;
    setMaterials(
      materials.map((m) => (m.id === editingId ? { 
        ...m, 
        name: editName.trim(),
        palletWeight: editPalletWeight ? parseFloat(editPalletWeight) : undefined,
        cratesPerPallet: editCratesPerPallet ? parseInt(editCratesPerPallet) : undefined,
      } : m))
    );
    setEditingId(null);
    setEditName("");
    setEditPalletWeight("");
    setEditCratesPerPallet("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
    setEditPalletWeight("");
    setEditCratesPerPallet("");
  };

  return (
    <div className="space-y-6">
      {/* Add Button */}
      {!isFormOpen && (
        <button
          onClick={() => setIsFormOpen(true)}
          className="w-full py-3 border-2 border-dashed border-slate-300 rounded-xl text-slate-500 hover:border-emerald-500 hover:text-emerald-600 hover:bg-emerald-50 transition-all flex items-center justify-center gap-2 font-medium"
        >
          <Plus size={20} />
          Přidat novou surovinu
        </button>
      )}

      {/* Add Form Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h3 className="font-bold text-slate-900">Nová surovina</h3>
                <button onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Název suroviny</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Např. Vepřová plec"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                    autoFocus
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Váha palety (kg)</label>
                    <input
                      type="number"
                      value={newPalletWeight}
                      onChange={(e) => setNewPalletWeight(e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Beden na paletě</label>
                    <input
                      type="number"
                      value={newCratesPerPallet}
                      onChange={(e) => setNewCratesPerPallet(e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors font-medium"
                >
                  Zrušit
                </button>
                <button
                  onClick={handleAdd}
                  disabled={!newName.trim()}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <Save size={18} />
                  Uložit
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Material List */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <h3 className="font-semibold text-slate-900">Seznam surovin</h3>
          <span className="text-sm text-slate-500">
            Celkem: {materials.length}
          </span>
        </div>
        
        <ul className="divide-y divide-slate-100">
          <AnimatePresence initial={false}>
            {materials.map((material) => (
              <motion.li
                key={material.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                {editingId === material.id ? (
                  <div className="flex-1 flex flex-col md:flex-row gap-2 items-start md:items-center">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 w-full px-3 py-1.5 border border-emerald-300 rounded-md focus:ring-2 focus:ring-emerald-500 outline-none"
                      placeholder="Název"
                      autoFocus
                    />
                    <input
                      type="number"
                      value={editPalletWeight}
                      onChange={(e) => setEditPalletWeight(e.target.value)}
                      className="w-full md:w-24 px-3 py-1.5 border border-emerald-300 rounded-md focus:ring-2 focus:ring-emerald-500 outline-none"
                      placeholder="Váha pal."
                    />
                    <input
                      type="number"
                      value={editCratesPerPallet}
                      onChange={(e) => setEditCratesPerPallet(e.target.value)}
                      className="w-full md:w-24 px-3 py-1.5 border border-emerald-300 rounded-md focus:ring-2 focus:ring-emerald-500 outline-none"
                      placeholder="Beden pal."
                    />
                    <div className="flex gap-2 w-full md:w-auto justify-end">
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
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-700">
                        {material.name}
                      </span>
                      {(material.palletWeight || material.cratesPerPallet) && (
                        <span className="text-xs text-slate-500">
                          {material.palletWeight ? `${material.palletWeight} kg/pal` : ""}
                          {material.palletWeight && material.cratesPerPallet ? " • " : ""}
                          {material.cratesPerPallet ? `${material.cratesPerPallet} beden/pal` : ""}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => startEdit(material)}
                        className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        title="Upravit"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(material.id)}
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
          
          {materials.length === 0 && (
            <li className="px-6 py-8 text-center text-slate-500">
              Seznam je prázdný. Přidejte první surovinu.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
