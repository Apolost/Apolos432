import { useState, useCallback, useEffect } from "react";
import type { ChangeEvent, DragEvent } from "react";
import * as XLSX from "xlsx";
import { Upload, Search, CheckCircle, AlertCircle, FileSpreadsheet, X, Tag, Save, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import { motion, AnimatePresence } from "motion/react";

interface OrderItem {
  kod: string;
  nazev: string;
  objednavka: number;
  chybi: number;
}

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
}

export function OrderProcessing() {
  const [excelData, setExcelData] = useState<OrderItem[]>(() => {
    const saved = localStorage.getItem("current_excel_data");
    return saved ? JSON.parse(saved) : [];
  });
  const [loading, setLoading] = useState(false);
  const [showOnlyMissing, setShowOnlyMissing] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(localStorage.getItem("current_file_name"));

  // Data for "Zařadit" modal
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [materialNumbers, setMaterialNumbers] = useState<MaterialNumber[]>([]);
  
  // Modal state
  const [selectedItem, setSelectedItem] = useState<OrderItem | null>(null);
  const [modalCustomerId, setModalCustomerId] = useState("");
  const [modalMaterialId, setModalMaterialId] = useState("");
  const [modalWeight, setModalWeight] = useState("");
  const [showAssignedModal, setShowAssignedModal] = useState(false);

  useEffect(() => {
    const loadData = () => {
      const c = localStorage.getItem("app_customers");
      if (c) setCustomers(JSON.parse(c));
      
      const m = localStorage.getItem("app_materials");
      if (m) setMaterials(JSON.parse(m));

      const mn = localStorage.getItem("app_material_numbers");
      if (mn) setMaterialNumbers(JSON.parse(mn));
    };
    
    loadData();
    // Listen for storage events to update if settings change in another tab
    window.addEventListener('storage', loadData);
    return () => window.removeEventListener('storage', loadData);
  }, []);

  useEffect(() => {
    localStorage.setItem("current_excel_data", JSON.stringify(excelData));
  }, [excelData]);

  useEffect(() => {
    if (fileName) localStorage.setItem("current_file_name", fileName);
    else localStorage.removeItem("current_file_name");
  }, [fileName]);

  const processFile = useCallback((file: File) => {
    setLoading(true);
    setFileName(file.name);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });
        
        const extractedData: OrderItem[] = [];
        
        // Start from index 1 to skip header
        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          const colC = row[2] ? String(row[2]).trim() : "";
          const colD = row[3] ? String(row[3]).trim() : "";
          
          if (!colC && !colD) continue;

          const objednavka = parseFloat(row[4]) || 0;
          const odvedeno = parseFloat(row[5]) || 0;
          const chybi = objednavka - odvedeno;

          extractedData.push({
            kod: colC,
            nazev: colD,
            objednavka,
            chybi,
          });
        }
        
        setExcelData(extractedData);
      } catch (error) {
        console.error("Error processing file:", error);
        alert("Chyba při čtení souboru. Ujistěte se, že jde o platný formát Excel nebo CSV.");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  }, []);

  const handleDrag = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, [processFile]);

  const handleChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  }, [processFile]);

  const resetUpload = () => {
    setExcelData([]);
    setFileName(null);
    setSearchQuery("");
  };

  const formatNumber = (num: number) => Number(Math.round(Number(num + "e2")) + "e-2");

  // Helper to get assignment info for an item
  const getAssignmentInfo = (kod: string) => {
    const mn = materialNumbers.find(m => m.code === kod);
    if (!mn) return null;
    const customer = customers.find(c => c.id === mn.customerId);
    const material = materials.find(m => m.id === mn.materialId);
    return { customer, material, weight: mn.weight };
  };

  const filteredData = excelData.filter((item) => {
    if (showOnlyMissing && item.chybi <= 0) return false;
    const searchLower = searchQuery.toLowerCase();
    return (
      item.kod.toLowerCase().includes(searchLower) ||
      item.nazev.toLowerCase().includes(searchLower)
    );
  });

  const unassignedItems = filteredData.filter(item => !getAssignmentInfo(item.kod));
  const assignedItems = filteredData.filter(item => getAssignmentInfo(item.kod));

  const openAssignModal = (item: OrderItem) => {
    setSelectedItem(item);
    // Try to find existing assignment to pre-fill
    const existing = materialNumbers.find(mn => mn.code === item.kod);
    if (existing) {
      setModalCustomerId(existing.customerId);
      setModalMaterialId(existing.materialId);
      setModalWeight(existing.weight.toString());
    } else {
      setModalCustomerId("");
      setModalMaterialId("");
      setModalWeight("");
    }
  };

  const saveAssignment = () => {
    if (!selectedItem || !modalCustomerId || !modalMaterialId || !modalWeight) return;

    const newWeight = parseFloat(modalWeight);
    const newAssignment: MaterialNumber = {
      id: crypto.randomUUID(),
      customerId: modalCustomerId,
      materialId: modalMaterialId,
      code: selectedItem.kod,
      weight: newWeight,
    };

    // Check if exists and update, or add new
    const existingIndex = materialNumbers.findIndex(mn => mn.code === selectedItem.kod);
    let updatedNumbers;
    if (existingIndex >= 0) {
      updatedNumbers = [...materialNumbers];
      updatedNumbers[existingIndex] = { ...updatedNumbers[existingIndex], ...newAssignment, id: updatedNumbers[existingIndex].id };
    } else {
      updatedNumbers = [...materialNumbers, newAssignment];
    }

    setMaterialNumbers(updatedNumbers);
    localStorage.setItem("app_material_numbers", JSON.stringify(updatedNumbers));
    setSelectedItem(null);
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <header className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="text-blue-600" size={28} />
              Přehled výroby
            </h1>
            <p className="text-slate-500 mt-1 text-sm md:text-base">
              Automatický výpočet chybějícího množství
            </p>
          </div>
          
          {excelData.length > 0 && (
            <div className="flex gap-2">
              <button
                onClick={() => {
                  if (confirm("Opravdu chcete smazat všechny nahrané objednávky?")) {
                    setExcelData([]);
                    setFileName(null);
                    setSearchQuery("");
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg shadow-sm hover:bg-red-50 transition-colors text-sm font-medium"
              >
                <Trash2 size={16} />
                Smazat vše
              </button>
              <button
                onClick={() => setShowAssignedModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm text-slate-700 hover:bg-slate-50 transition-colors text-sm font-medium"
              >
                <Tag size={16} />
                Zařazené položky
              </button>
              <button
                onClick={() => {
                  if (confirm("Opravdu chcete smazat všechny objednávky?")) {
                    setExcelData([]);
                    setFileName(null);
                    localStorage.removeItem("current_excel_data");
                    localStorage.removeItem("current_file_name");
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-red-200 rounded-lg shadow-sm text-red-600 hover:bg-red-50 transition-colors text-sm font-medium"
              >
                <Trash2 size={16} />
                Smazat vše
              </button>
              <button
                onClick={resetUpload}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm text-slate-700 hover:bg-slate-50 transition-colors text-sm font-medium"
              >
                <Upload size={16} />
                Nahrát jiný
              </button>
            </div>
          )}
        </header>

        <AnimatePresence mode="wait">
          {excelData.length === 0 ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={clsx(
                "relative flex flex-col items-center justify-center w-full h-64 md:h-80 border-2 border-dashed rounded-xl transition-colors cursor-pointer bg-white",
                dragActive ? "border-blue-500 bg-blue-50" : "border-slate-300 hover:bg-slate-50"
              )}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => document.getElementById("file-upload")?.click()}
            >
              <input
                id="file-upload"
                type="file"
                className="hidden"
                accept=".xlsx, .xls, .csv"
                onChange={handleChange}
              />
              
              {loading ? (
                <div className="text-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-slate-600 font-medium">Zpracovávám data...</p>
                </div>
              ) : (
                <div className="text-center p-6">
                  <Upload className="mx-auto h-12 w-12 text-blue-500 mb-4" />
                  <h3 className="text-lg font-semibold text-slate-700 mb-1">
                    Klikněte nebo přetáhněte soubor
                  </h3>
                  <p className="text-slate-500 text-sm mb-4">
                    .xlsx, .csv (export z Bizerby)
                  </p>
                  <button className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg shadow transition-colors pointer-events-none text-sm">
                    Vybrat soubor
                  </button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"
            >
              {/* Controls */}
              <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center w-full md:w-auto">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showOnlyMissing}
                      onChange={(e) => setShowOnlyMissing(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    <span className="ml-3 text-sm font-medium text-slate-700">
                      Jen chybějící
                    </span>
                  </label>
                </div>

                <div className="relative w-full md:w-72">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                    <Search className="w-4 h-4 text-slate-500" />
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-white border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 p-2.5 outline-none transition-colors"
                    placeholder="Hledat..."
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              </div>

              {/* Mobile List View (Cards) */}
              <div className="md:hidden space-y-8">
                {unassignedItems.length > 0 && (
                  <div>
                    <h3 className="px-4 py-2 text-sm font-semibold text-red-600 bg-red-50 border-y border-red-100">
                      Nezařazené položky ({unassignedItems.length})
                    </h3>
                    <div className="divide-y divide-slate-100">
                      {unassignedItems.map((item, index) => (
                        <div key={`${item.kod}-${index}`} className="p-4 bg-white">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <span className="text-xs font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                {item.kod}
                              </span>
                              <h3 className="font-medium text-slate-900 mt-1">{item.nazev}</h3>
                            </div>
                            <div className="text-right">
                               {item.chybi > 0 ? (
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-md text-sm font-bold bg-red-100 text-red-700 border border-red-200">
                                    -{formatNumber(item.chybi)}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
                                    Hotovo
                                  </span>
                                )}
                            </div>
                          </div>
                          
                          <div className="flex justify-between items-center mt-3">
                            <div className="text-sm text-slate-500">
                              Obj: <span className="font-medium text-slate-700">{formatNumber(item.objednavka)}</span>
                            </div>
                            
                            <button
                              onClick={() => openAssignModal(item)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
                            >
                              <Tag size={14} />
                              Zařadit
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {assignedItems.length > 0 && (
                  <div>
                    <h3 className="px-4 py-2 text-sm font-semibold text-emerald-600 bg-emerald-50 border-y border-emerald-100">
                      Zařazené položky ({assignedItems.length})
                    </h3>
                    <div className="divide-y divide-slate-100">
                      {assignedItems.map((item, index) => {
                        const assignment = getAssignmentInfo(item.kod);
                        return (
                          <div key={`${item.kod}-${index}`} className="p-4 bg-white">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <span className="text-xs font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                  {item.kod}
                                </span>
                                <h3 className="font-medium text-slate-900 mt-1">{item.nazev}</h3>
                              </div>
                              <div className="text-right">
                                 {item.chybi > 0 ? (
                                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-sm font-bold bg-red-100 text-red-700 border border-red-200">
                                      -{formatNumber(item.chybi)}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
                                      Hotovo
                                    </span>
                                  )}
                              </div>
                            </div>
                            
                            <div className="flex justify-between items-center mt-3">
                              <div className="text-sm text-slate-500">
                                Obj: <span className="font-medium text-slate-700">{formatNumber(item.objednavka)}</span>
                              </div>
                              
                              <button
                                onClick={() => openAssignModal(item)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors bg-purple-50 text-purple-700 border border-purple-200"
                              >
                                <Tag size={14} />
                                Upravit
                              </button>
                            </div>
                            
                            {assignment && (
                              <div className="mt-2 pt-2 border-t border-slate-50 text-xs text-slate-500 flex flex-wrap gap-2">
                                <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded">{assignment.customer?.name}</span>
                                <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">{assignment.material?.name}</span>
                                <span className="bg-slate-50 text-slate-600 px-2 py-0.5 rounded">{assignment.weight} kg/ks</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {filteredData.length === 0 && (
                  <div className="p-8 text-center text-slate-500">
                    Žádné položky k zobrazení.
                  </div>
                )}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto space-y-8">
                {unassignedItems.length > 0 && (
                  <div>
                    <h3 className="px-6 py-3 text-sm font-semibold text-red-600 bg-red-50 border-y border-red-100">
                      Nezařazené položky ({unassignedItems.length})
                    </h3>
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                          <th className="px-6 py-4 font-semibold">Kód</th>
                          <th className="px-6 py-4 font-semibold">Název Výrobku</th>
                          <th className="px-6 py-4 font-semibold text-right">Objednáno</th>
                          <th className="px-6 py-4 font-semibold text-right bg-blue-50 text-blue-800">
                            Chybí
                          </th>
                          <th className="px-6 py-4 font-semibold text-right">Akce</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {unassignedItems.map((item, index) => (
                          <tr
                            key={`${item.kod}-${index}`}
                            className="hover:bg-blue-50/50 transition-colors group"
                          >
                            <td className="px-6 py-4 text-sm font-medium text-slate-900 border-r border-slate-100 w-24">
                              {item.kod}
                            </td>
                            <td className="px-6 py-4 text-sm text-slate-700">
                              <div>{item.nazev}</div>
                            </td>
                            <td className="px-6 py-4 text-sm text-slate-600 text-right font-medium w-32">
                              {formatNumber(item.objednavka)}
                            </td>
                            <td className="px-6 py-4 text-right bg-blue-50/30 group-hover:bg-blue-100/30 transition-colors w-32">
                              {item.chybi > 0 ? (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-sm font-bold bg-red-100 text-red-700 border border-red-200 shadow-sm">
                                  {formatNumber(item.chybi)}
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Hotovo
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right w-32">
                              <button
                                onClick={() => openAssignModal(item)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors bg-white border border-slate-300 text-slate-600 hover:bg-slate-50"
                              >
                                <Tag size={14} />
                                Zařadit
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {assignedItems.length > 0 && (
                  <div>
                    <h3 className="px-6 py-3 text-sm font-semibold text-emerald-600 bg-emerald-50 border-y border-emerald-100">
                      Zařazené položky ({assignedItems.length})
                    </h3>
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                          <th className="px-6 py-4 font-semibold">Kód</th>
                          <th className="px-6 py-4 font-semibold">Název Výrobku</th>
                          <th className="px-6 py-4 font-semibold text-right">Objednáno</th>
                          <th className="px-6 py-4 font-semibold text-right bg-blue-50 text-blue-800">
                            Chybí
                          </th>
                          <th className="px-6 py-4 font-semibold text-right">Akce</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {assignedItems.map((item, index) => {
                          const assignment = getAssignmentInfo(item.kod);
                          return (
                            <tr
                              key={`${item.kod}-${index}`}
                              className="hover:bg-blue-50/50 transition-colors group"
                            >
                              <td className="px-6 py-4 text-sm font-medium text-slate-900 border-r border-slate-100 w-24">
                                {item.kod}
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-700">
                                <div>{item.nazev}</div>
                                {assignment && (
                                  <div className="flex gap-2 mt-1">
                                    <span className="text-xs bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-100">{assignment.customer?.name}</span>
                                    <span className="text-xs bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-100">{assignment.material?.name}</span>
                                  </div>
                                )}
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-600 text-right font-medium w-32">
                                {formatNumber(item.objednavka)}
                              </td>
                              <td className="px-6 py-4 text-right bg-blue-50/30 group-hover:bg-blue-100/30 transition-colors w-32">
                                {item.chybi > 0 ? (
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-md text-sm font-bold bg-red-100 text-red-700 border border-red-200 shadow-sm">
                                    {formatNumber(item.chybi)}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Hotovo
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 text-right w-32">
                                <button
                                  onClick={() => openAssignModal(item)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100"
                                >
                                  <Tag size={14} />
                                  Upravit
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {filteredData.length === 0 && (
                  <div className="px-6 py-12 text-center text-slate-500">
                    <AlertCircle className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                    <p className="text-lg font-medium">
                      Žádné položky k zobrazení.
                    </p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="bg-slate-50 px-6 py-3 text-sm text-slate-500 flex justify-between items-center border-t border-slate-200">
                <span>Zobrazeno: {filteredData.length}</span>
                {fileName && <span className="text-xs text-slate-400 truncate max-w-[150px]">{fileName}</span>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Assigned Items Modal */}
        <AnimatePresence>
          {showAssignedModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <Tag size={18} className="text-purple-600" />
                    Zařazené objednávky
                  </h3>
                  <button onClick={() => setShowAssignedModal(false)} className="text-slate-400 hover:text-slate-600">
                    <X size={20} />
                  </button>
                </div>
                
                <div className="overflow-y-auto p-0">
                  {excelData.filter(item => getAssignmentInfo(item.kod)).length === 0 ? (
                    <div className="p-8 text-center text-slate-500">
                      Žádné položky z aktuálního souboru nejsou zařazené.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {excelData.filter(item => getAssignmentInfo(item.kod)).map((item, idx) => {
                        const assignment = getAssignmentInfo(item.kod);
                        if (!assignment) return null;
                        return (
                          <div key={idx} className="p-4 hover:bg-slate-50 transition-colors">
                            <div className="flex justify-between items-start mb-1">
                              <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-medium">
                                {item.kod}
                              </span>
                              <span className="text-xs text-slate-400">
                                {assignment.weight} kg/ks
                              </span>
                            </div>
                            <div className="font-medium text-slate-900 mb-2">{item.nazev}</div>
                            <div className="flex flex-col gap-1 text-sm">
                              <div className="flex items-center gap-2 text-blue-700 bg-blue-50 px-2 py-1 rounded w-fit">
                                <span className="font-medium">Zákazník:</span> {assignment.customer?.name}
                              </div>
                              <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 px-2 py-1 rounded w-fit">
                                <span className="font-medium">Surovina:</span> {assignment.material?.name}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                  <button
                    onClick={() => setShowAssignedModal(false)}
                    className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                  >
                    Zavřít
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Assignment Modal */}
        <AnimatePresence>
          {selectedItem && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                  <h3 className="font-bold text-slate-900">Zařadit položku</h3>
                  <button onClick={() => setSelectedItem(null)} className="text-slate-400 hover:text-slate-600">
                    <X size={20} />
                  </button>
                </div>
                
                <div className="p-6 space-y-4">
                  <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                    <div className="text-xs text-blue-600 font-mono mb-1">{selectedItem.kod}</div>
                    <div className="font-medium text-blue-900">{selectedItem.nazev}</div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Zákazník</label>
                    <select
                      value={modalCustomerId}
                      onChange={(e) => setModalCustomerId(e.target.value)}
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
                      value={modalMaterialId}
                      onChange={(e) => setModalMaterialId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                    >
                      <option value="">Vyberte surovinu</option>
                      {materials.map(m => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Váha bedny (kg)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={modalWeight}
                      onChange={(e) => setModalWeight(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                    />
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                  <button
                    onClick={() => setSelectedItem(null)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors font-medium"
                  >
                    Zrušit
                  </button>
                  <button
                    onClick={saveAssignment}
                    disabled={!modalCustomerId || !modalMaterialId || !modalWeight}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <Save size={18} />
                    Uložit
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
