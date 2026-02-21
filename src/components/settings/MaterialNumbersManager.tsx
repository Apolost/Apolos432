import { useState, useEffect } from "react";
import { ArrowLeft, Plus, Trash2, Edit2, Save, X, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface Customer {
  id: string;
  name: string;
}

interface Material {
  id: string;
  name: string;
}

interface MaterialNumber {
  id: string;
  customerId: string;
  materialId: string;
  code: string;
  weight: number;
  traysPerCrate?: number;
  packagingType?: string;
  isMarinade?: boolean;
  marinadePercent?: number;
  isICut?: boolean;
}

interface MaterialNumbersManagerProps {
  onBack: () => void;
}

export function MaterialNumbersManager({ onBack }: MaterialNumbersManagerProps) {
  // Load data
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [materialNumbers, setMaterialNumbers] = useState<MaterialNumber[]>(() => {
    const saved = localStorage.getItem("app_material_numbers");
    return saved ? JSON.parse(saved) : [];
  });

  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [code, setCode] = useState("");
  const [weight, setWeight] = useState("");
  const [traysPerCrate, setTraysPerCrate] = useState("");
  const [packagingType, setPackagingType] = useState("OA");
  const [isMarinade, setIsMarinade] = useState(false);
  const [marinadePercent, setMarinadePercent] = useState("");
  const [isICut, setIsICut] = useState(false);
  
  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editWeight, setEditWeight] = useState("");
  const [editTraysPerCrate, setEditTraysPerCrate] = useState("");
  const [editPackagingType, setEditPackagingType] = useState("OA");
  const [editIsMarinade, setEditIsMarinade] = useState(false);
  const [editMarinadePercent, setEditMarinadePercent] = useState("");
  const [editIsICut, setEditIsICut] = useState(false);

  // Accordion state
  const [expandedCustomers, setExpandedCustomers] = useState<string[]>([]);

  useEffect(() => {
    const loadedCustomers = localStorage.getItem("app_customers");
    if (loadedCustomers) setCustomers(JSON.parse(loadedCustomers));

    const loadedMaterials = localStorage.getItem("app_materials");
    if (loadedMaterials) setMaterials(JSON.parse(loadedMaterials));
  }, []);

  useEffect(() => {
    localStorage.setItem("app_material_numbers", JSON.stringify(materialNumbers));
  }, [materialNumbers]);

  const toggleCustomerExpand = (customerId: string) => {
    setExpandedCustomers(prev => 
      prev.includes(customerId) 
        ? prev.filter(id => id !== customerId)
        : [...prev, customerId]
    );
  };

  const handleAdd = () => {
    if (!selectedCustomerId || !selectedMaterialId || !code || !weight) {
      alert("Vyplňte prosím všechna pole.");
      return;
    }

    if (code.length !== 6) {
        alert("Kód musí mít přesně 6 míst.");
        return;
    }

    const newRecord: MaterialNumber = {
      id: crypto.randomUUID(),
      customerId: selectedCustomerId,
      materialId: selectedMaterialId,
      code: code,
      weight: parseFloat(weight),
      traysPerCrate: packagingType !== "VL" ? parseInt(traysPerCrate) || 0 : undefined,
      packagingType: packagingType,
      isMarinade: isMarinade,
      marinadePercent: isMarinade ? parseFloat(marinadePercent) || 0 : undefined,
      isICut: isICut,
    };

    setMaterialNumbers([...materialNumbers, newRecord]);
    
    // Reset form
    setCode("");
    setWeight("");
    setTraysPerCrate("");
    setPackagingType("OA");
    setIsMarinade(false);
    setMarinadePercent("");
    setIsICut(false);
    setIsFormOpen(false);
    
    // Auto expand the customer we just added to
    if (!expandedCustomers.includes(selectedCustomerId)) {
        setExpandedCustomers(prev => [...prev, selectedCustomerId]);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm("Opravdu chcete smazat tento záznam?")) {
      setMaterialNumbers(materialNumbers.filter((mn) => mn.id !== id));
    }
  };

  const startEdit = (mn: MaterialNumber) => {
    setEditingId(mn.id);
    setEditCode(mn.code);
    setEditWeight(mn.weight.toString());
    setEditTraysPerCrate(mn.traysPerCrate?.toString() || "");
    setEditPackagingType(mn.packagingType || "OA");
    setEditIsMarinade(mn.isMarinade || false);
    setEditMarinadePercent(mn.marinadePercent?.toString() || "");
    setEditIsICut(mn.isICut || false);
  };

  const saveEdit = () => {
    if (!editCode || !editWeight) return;
    
    setMaterialNumbers(
      materialNumbers.map((mn) => 
        mn.id === editingId 
          ? { 
              ...mn, 
              code: editCode, 
              weight: parseFloat(editWeight),
              traysPerCrate: editPackagingType !== "VL" ? parseInt(editTraysPerCrate) || 0 : undefined,
              packagingType: editPackagingType,
              isMarinade: editIsMarinade,
              marinadePercent: editIsMarinade ? parseFloat(editMarinadePercent) || 0 : undefined,
              isICut: editIsICut,
            } 
          : mn
      )
    );
    setEditingId(null);
    setEditCode("");
    setEditWeight("");
    setEditTraysPerCrate("");
    setEditPackagingType("OA");
    setEditIsMarinade(false);
    setEditMarinadePercent("");
    setEditIsICut(false);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditCode("");
    setEditWeight("");
    setEditTraysPerCrate("");
    setEditPackagingType("OA");
    setEditIsMarinade(false);
    setEditMarinadePercent("");
    setEditIsICut(false);
  };

  // Group material numbers by customer
  const groupedNumbers = customers.map(customer => ({
    customer,
    numbers: materialNumbers.filter(mn => mn.customerId === customer.id)
  })).filter(group => group.numbers.length > 0);

  const [activeCustomerTab, setActiveCustomerTab] = useState<string | null>(null);

  // Set first customer as active by default if available
  useEffect(() => {
    if (groupedNumbers.length > 0 && !activeCustomerTab) {
      setActiveCustomerTab(groupedNumbers[0].customer.id);
    }
  }, [groupedNumbers]);

  return (
    <div className="space-y-6">
      {/* Add Button */}
      {!isFormOpen && (
        <button
          onClick={() => setIsFormOpen(true)}
          className="w-full py-3 border-2 border-dashed border-slate-300 rounded-xl text-slate-500 hover:border-purple-500 hover:text-purple-600 hover:bg-purple-50 transition-all flex items-center justify-center gap-2 font-medium mb-6"
        >
          <Plus size={20} />
          Přidat nový produkt
        </button>
      )}

      {/* Add Form */}
      <AnimatePresence>
        {isFormOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-6"
          >
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold text-slate-900">Nový záznam</h3>
                <button onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={20} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Zákazník</label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    <option value="">Vyberte zákazníka</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Surovina</label>
                  <select
                    value={selectedMaterialId}
                    onChange={(e) => setSelectedMaterialId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    <option value="">Vyberte surovinu</option>
                    {materials.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Kód (6 míst)</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Váha bedny (kg)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Typ balení</label>
                  <select
                    value={packagingType}
                    onChange={(e) => setPackagingType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    {["OA", "RB", "VL", "VAC"].map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-4 pt-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMarinade}
                      onChange={(e) => setIsMarinade(e.target.checked)}
                      className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
                    />
                    <span className="text-sm font-medium text-slate-700">Marináda</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isICut}
                      onChange={(e) => setIsICut(e.target.checked)}
                      className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
                    />
                    <span className="text-sm font-medium text-slate-700">I-Cut (KFC)</span>
                  </label>
                </div>

                {isMarinade && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Procento marinády (%)</label>
                    <input
                      type="number"
                      value={marinadePercent}
                      onChange={(e) => setMarinadePercent(e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                    />
                  </div>
                )}

                {packagingType !== "VL" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Misek v bedně</label>
                      <input
                        type="number"
                        value={traysPerCrate}
                        onChange={(e) => setTraysPerCrate(e.target.value)}
                        placeholder="0"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Váha jedna miska (kg)</label>
                      <div className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 font-medium">
                        {weight && traysPerCrate && parseInt(traysPerCrate) > 0 
                          ? (parseFloat(weight) / parseInt(traysPerCrate)).toFixed(3) 
                          : "0.000"} kg
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleAdd}
                  className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 font-medium transition-colors flex items-center gap-2"
                >
                  <Save size={18} />
                  Uložit
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Customer Tabs */}
      {groupedNumbers.length > 0 ? (
        <div className="space-y-6">
          {/* Horizontal Scrollable Tabs */}
          <div className="flex overflow-x-auto pb-2 gap-2 scrollbar-hide">
            {groupedNumbers.map(({ customer }) => (
              <button
                key={customer.id}
                onClick={() => setActiveCustomerTab(customer.id)}
                className={`flex-shrink-0 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  activeCustomerTab === customer.id
                    ? "bg-purple-600 text-white shadow-md"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                {customer.name}
              </button>
            ))}
          </div>

          {/* Active Customer Content */}
          <AnimatePresence mode="wait">
            {activeCustomerTab && (
              <motion.div
                key={activeCustomerTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-4 font-medium">Surovina</th>
                        <th className="px-6 py-4 font-medium">Kód</th>
                        <th className="px-6 py-4 font-medium">Balení</th>
                        <th className="px-6 py-4 font-medium">Vlastnosti</th>
                        <th className="px-6 py-4 font-medium text-right">Misek</th>
                        <th className="px-6 py-4 font-medium text-right">Váha/ks (kg)</th>
                        <th className="px-6 py-4 font-medium text-right">Váha/miska (kg)</th>
                        <th className="px-6 py-4 font-medium text-right">Akce</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {groupedNumbers
                        .find(g => g.customer.id === activeCustomerTab)
                        ?.numbers.map((mn) => {
                          const materialName = materials.find(m => m.id === mn.materialId)?.name || "Neznámá surovina";
                          const isEditing = editingId === mn.id;

                          return (
                            <tr key={mn.id} className="hover:bg-slate-50 transition-colors">
                              <td className="px-6 py-4 text-sm text-slate-900 font-medium">
                                {materialName}
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-600 font-mono">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    maxLength={6}
                                    value={editCode}
                                    onChange={(e) => setEditCode(e.target.value.replace(/\D/g, ''))}
                                    className="w-24 px-2 py-1 border border-purple-300 rounded focus:outline-none focus:ring-1 focus:ring-purple-500"
                                  />
                                ) : (
                                  mn.code
                                )}
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-600">
                                {isEditing ? (
                                  <select
                                    value={editPackagingType}
                                    onChange={(e) => setEditPackagingType(e.target.value)}
                                    className="px-2 py-1 border border-purple-300 rounded focus:outline-none focus:ring-1 focus:ring-purple-500"
                                  >
                                    {["OA", "RB", "VL", "VAC"].map(type => (
                                      <option key={type} value={type}>{type}</option>
                                    ))}
                                  </select>
                                ) : (
                                  mn.packagingType || "OA"
                                )}
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-600">
                                {isEditing ? (
                                  <div className="flex flex-col gap-2">
                                    <label className="flex items-center gap-2 text-xs">
                                      <input
                                        type="checkbox"
                                        checked={editIsMarinade}
                                        onChange={(e) => setEditIsMarinade(e.target.checked)}
                                        className="rounded border-slate-300"
                                      />
                                      Marináda
                                    </label>
                                    {editIsMarinade && (
                                      <input
                                        type="number"
                                        value={editMarinadePercent}
                                        onChange={(e) => setEditMarinadePercent(e.target.value)}
                                        className="w-16 px-1 py-0.5 border border-slate-300 rounded text-xs"
                                        placeholder="%"
                                      />
                                    )}
                                    <label className="flex items-center gap-2 text-xs">
                                      <input
                                        type="checkbox"
                                        checked={editIsICut}
                                        onChange={(e) => setEditIsICut(e.target.checked)}
                                        className="rounded border-slate-300"
                                      />
                                      I-Cut
                                    </label>
                                  </div>
                                ) : (
                                  <div className="flex flex-col gap-1">
                                    {mn.isMarinade && (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800">
                                        Marináda {mn.marinadePercent}%
                                      </span>
                                    )}
                                    {mn.isICut && (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                        I-Cut
                                      </span>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-600 text-right">
                                {isEditing ? (
                                  editPackagingType !== "VL" ? (
                                    <input
                                      type="number"
                                      value={editTraysPerCrate}
                                      onChange={(e) => setEditTraysPerCrate(e.target.value)}
                                      className="w-16 px-2 py-1 border border-purple-300 rounded focus:outline-none focus:ring-1 focus:ring-purple-500 text-right"
                                    />
                                  ) : "-"
                                ) : (
                                  mn.packagingType !== "VL" ? mn.traysPerCrate || 0 : "-"
                                )}
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-600 text-right">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={editWeight}
                                    onChange={(e) => setEditWeight(e.target.value)}
                                    className="w-20 px-2 py-1 border border-purple-300 rounded focus:outline-none focus:ring-1 focus:ring-purple-500 text-right"
                                  />
                                ) : (
                                  mn.weight.toFixed(2)
                                )}
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-600 text-right">
                                {(() => {
                                  const w = isEditing ? parseFloat(editWeight) : mn.weight;
                                  const t = isEditing ? parseInt(editTraysPerCrate) : mn.traysPerCrate;
                                  const p = isEditing ? editPackagingType : mn.packagingType;
                                  
                                  if (p === "VL" || !t || t <= 0) return "-";
                                  return (w / t).toFixed(3);
                                })()}
                              </td>
                              <td className="px-6 py-4 text-right">
                                {isEditing ? (
                                  <div className="flex justify-end gap-2">
                                    <button onClick={saveEdit} className="text-green-600 hover:bg-green-50 p-1.5 rounded-lg transition-colors"><Save size={18} /></button>
                                    <button onClick={cancelEdit} className="text-slate-400 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"><X size={18} /></button>
                                  </div>
                                ) : (
                                  <div className="flex justify-end gap-2">
                                    <button onClick={() => startEdit(mn)} className="text-slate-400 hover:text-purple-600 hover:bg-purple-50 p-1.5 rounded-lg transition-colors"><Edit2 size={18} /></button>
                                    <button onClick={() => handleDelete(mn.id)} className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors"><Trash2 size={18} /></button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        !isFormOpen && (
          <div className="text-center py-12 text-slate-500 bg-white rounded-xl border border-slate-200 border-dashed">
            Zatím nejsou definovány žádné produkty.
          </div>
        )
      )}
    </div>
  );
}
