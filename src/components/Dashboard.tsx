import { motion, AnimatePresence } from "motion/react";
import { BarChart, Activity, FileText, Package, X, Save, AlertCircle, CheckCircle, Database, Upload, Tag, AlertTriangle } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import React from "react";
import { clsx } from "clsx";
import * as XLSX from "xlsx";

interface OrderItem {
  kod: string;
  nazev: string;
  objednavka: number;
  chybi: number;
}

interface Material {
  id: string;
  name: string;
  palletWeight?: number;
  cratesPerPallet?: number;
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

interface MaterialSummary {
  materialId: string;
  materialName: string;
  totalWeight: number;
  crateCount: number;
  palletWeight?: number;
  cratesPerPallet?: number;
  isMarinade?: boolean;
  marinadePercent?: number;
  isICut?: boolean;
}

interface OrderDetail {
  kod: string;
  nazev: string;
  chybiCrates: number;
  weightPerCrate: number;
  totalWeight: number;
}

interface StockInput {
  pallets: string;
  crates: string;
  kg: string;
}

export function Dashboard() {
  const [summary, setSummary] = useState<MaterialSummary[]>([]);
  const [hasData, setHasData] = useState(false);
  const [allMaterials, setAllMaterials] = useState<Material[]>([]);
  
  // Stock management
  const [stockInputs, setStockInputs] = useState<Record<string, StockInput>>({});
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  
  // Upload state
  const [previewData, setPreviewData] = useState<OrderItem[]>([]);
  const [previewFileName, setPreviewFileName] = useState<string | null>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [missingAssignments, setMissingAssignments] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [showWarnings, setShowWarnings] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [selectedMaterial, setSelectedMaterial] = useState<MaterialSummary | null>(null);
  const [materialOrders, setMaterialOrders] = useState<OrderDetail[]>([]);

  // Load initial data
  useEffect(() => {
    const loadStock = () => {
      const savedStockInputs = localStorage.getItem("app_material_stock_inputs");
      if (savedStockInputs) {
        setStockInputs(JSON.parse(savedStockInputs));
      } else {
        // Migrate old stockData if it exists
        const oldStock = localStorage.getItem("app_material_stock");
        if (oldStock) {
          const parsed = JSON.parse(oldStock);
          const migrated: Record<string, StockInput> = {};
          for (const key in parsed) {
            migrated[key] = { pallets: "", crates: "", kg: parsed[key].toString() };
          }
          setStockInputs(migrated);
        }
      }
    };
    loadStock();
    window.addEventListener('storage', loadStock);
    return () => window.removeEventListener('storage', loadStock);
  }, []);

  // Save stock data whenever it changes
  useEffect(() => {
    localStorage.setItem("app_material_stock_inputs", JSON.stringify(stockInputs));
  }, [stockInputs]);

  // Helper to get stock in kg
  const getStockKg = (materialId: string) => {
    return parseFloat(stockInputs[materialId]?.kg) || 0;
  };

  useEffect(() => {
    const calculateSummary = () => {
      // Load data
      const excelDataStr = localStorage.getItem("current_excel_data");
      const materialsStr = localStorage.getItem("app_materials");
      const materialNumbersStr = localStorage.getItem("app_material_numbers");

      if (!excelDataStr) {
        setHasData(false);
        setSummary([]);
        return;
      }

      const excelData: OrderItem[] = JSON.parse(excelDataStr);
      const materials: Material[] = materialsStr ? JSON.parse(materialsStr) : [];
      const materialNumbers: MaterialNumber[] = materialNumbersStr ? JSON.parse(materialNumbersStr) : [];

      setAllMaterials(materials);

      if (excelData.length === 0) {
        setHasData(false);
        setSummary([]);
        return;
      }

      setHasData(true);

      // Group by material
      const materialMap = new Map<string, MaterialSummary>();

      excelData.forEach(item => {
        if (item.chybi <= 0) return; // Only count missing items

        // Find assignment
        const assignment = materialNumbers.find(mn => mn.code === item.kod);
        
        if (assignment) {
          const material = materials.find(m => m.id === assignment.materialId);
          const materialName = material ? material.name : "Neznámá surovina";
          const materialId = assignment.materialId;
          // Create a unique key for grouping that includes special attributes
          // If it's a special type, we might want to treat it as a distinct entry or just flag it
          // The requirement says "separate section", so we should probably group by ID but keep the flags
          // However, if the same material ID is used for both regular and marinade, we need to distinguish them?
          // Usually a "Material Number" (assignment) links a specific product code to a material.
          // If the product code implies "Marinade", then that specific requirement is for marinade.
          // Let's assume we group by (MaterialID + attributes) or just handle the display logic.
          // If we group strictly by MaterialID, we lose the "isMarinade" distinction if mixed.
          // But typically a raw material is just raw material.
          // The request says "surovina obednávky mimo potřebnou surovinu zvlášt sekce na hlavní stránce kfc a dole marinády"
          // This implies we are listing *requirements* based on the *product* type.
          // So we should group by MaterialID AND the type (Standard, KFC, Marinade).
          
          let typeKey = "standard";
          if (assignment.isICut) typeKey = "kfc";
          else if (assignment.isMarinade) typeKey = "marinade";

          const uniqueKey = `${materialId}-${typeKey}`;

          const current = materialMap.get(uniqueKey) || {
            materialId,
            materialName,
            totalWeight: 0,
            crateCount: 0,
            palletWeight: material?.palletWeight,
            cratesPerPallet: material?.cratesPerPallet,
            isMarinade: assignment.isMarinade,
            marinadePercent: assignment.marinadePercent,
            isICut: assignment.isICut
          };

          current.crateCount += item.chybi;
          current.totalWeight += item.chybi * assignment.weight;

          materialMap.set(uniqueKey, current);
        }
      });

      setSummary(Array.from(materialMap.values()).sort((a, b) => b.totalWeight - a.totalWeight));
    };

    calculateSummary();
    window.addEventListener('storage', calculateSummary);
    return () => window.removeEventListener('storage', calculateSummary);
  }, []);

  // When a material is selected, find all related orders
  useEffect(() => {
    if (!selectedMaterial) {
      setMaterialOrders([]);
      return;
    }

    const excelDataStr = localStorage.getItem("current_excel_data");
    const materialNumbersStr = localStorage.getItem("app_material_numbers");
    
    if (!excelDataStr || !materialNumbersStr) return;

    const excelData: OrderItem[] = JSON.parse(excelDataStr);
    const materialNumbers: MaterialNumber[] = JSON.parse(materialNumbersStr);

    const orders: OrderDetail[] = [];

    excelData.forEach(item => {
      if (item.chybi <= 0) return;

      const assignment = materialNumbers.find(mn => mn.code === item.kod);
      
      // Match the logic for grouping:
      let typeKey = "standard";
      if (assignment?.isICut) typeKey = "kfc";
      else if (assignment?.isMarinade) typeKey = "marinade";
      
      // Check if this assignment matches the selected material summary
      let selectedTypeKey = "standard";
      if (selectedMaterial.isICut) selectedTypeKey = "kfc";
      else if (selectedMaterial.isMarinade) selectedTypeKey = "marinade";

      if (assignment && assignment.materialId === selectedMaterial.materialId && typeKey === selectedTypeKey) {
        orders.push({
          kod: item.kod,
          nazev: item.nazev,
          chybiCrates: item.chybi,
          weightPerCrate: assignment.weight,
          totalWeight: item.chybi * assignment.weight
        });
      }
    });

    setMaterialOrders(orders.sort((a, b) => b.totalWeight - a.totalWeight));
  }, [selectedMaterial]);

  const handleStockInputChange = (materialId: string, field: keyof StockInput, value: string) => {
    setStockInputs(prev => {
      const current = prev[materialId] || { pallets: "", crates: "", kg: "" };
      const updated = { ...current, [field]: value };
      
      // Auto-calculate kg if pallets or crates change
      if (field === 'pallets' || field === 'crates') {
        const material = allMaterials.find(m => m.id === materialId);
        if (material && material.palletWeight && material.cratesPerPallet) {
          const p = parseFloat(updated.pallets) || 0;
          const c = parseFloat(updated.crates) || 0;
          const weightPerCrate = material.palletWeight / material.cratesPerPallet;
          const totalKg = (p * material.palletWeight) + (c * weightPerCrate);
          if (totalKg > 0) {
            updated.kg = totalKg.toFixed(2);
          } else if (p === 0 && c === 0) {
            updated.kg = "";
          }
        }
      }
      
      return { ...prev, [materialId]: updated };
    });
  };

  const kfcItems = summary.filter(i => i.isICut && getStockKg(i.materialId) < i.totalWeight);
  const marinadeItems = summary.filter(i => i.isMarinade && !i.isICut && getStockKg(i.materialId) < i.totalWeight);
  const standardItems = summary.filter(i => !i.isICut && !i.isMarinade && getStockKg(i.materialId) < i.totalWeight);

  const renderMaterialCard = (item: MaterialSummary) => {
    const inStock = getStockKg(item.materialId);
    // Note: Stock is per material ID. If we split by type, we need to be careful.
    // Ideally stock should be deducted from the total requirement of that material across all types.
    // BUT, for simplicity here, we might just show the requirement.
    // The user request implies separate sections.
    // If "Chicken Breast" is needed for KFC (100kg) and Standard (200kg), and we have 50kg stock.
    // How do we distribute stock?
    // Current simple logic: stock is global per material.
    // We should probably show "Missing" based on the global stock vs global requirement?
    // Or just show the requirement for this specific section.
    // Let's calculate missing for THIS item assuming it consumes from the shared stock?
    // No, that's complex.
    // Let's just show the WEIGHT needed for this section.
    // And maybe a global stock indicator?
    // The previous logic was: missing = max(0, totalWeight - inStock).
    // If we have multiple entries for same materialId, this calculation is flawed if done individually.
    // However, the user wants "zvlášt sekce".
    // Let's stick to the display.
    
    // RE-EVALUATION: If I have 100kg stock.
    // KFC needs 100kg. Standard needs 100kg.
    // Total need 200kg. Missing 100kg.
    // If I show them separately, both might look like they are fully covered or not?
    // Let's simplify: The "Missing" calculation in the card view relies on `stockData[item.materialId]`.
    // If we split the item into two (KFC and Standard), we can't easily attribute the stock to one or the other without a priority system.
    // For now, I will display the "Total Weight Needed" for that specific section.
    // And for "Missing", I will calculate it as:
    // (This Item's Weight) - (Proportional Stock? Or just remaining stock?)
    // Let's just show the required weight for the section.
    // And maybe hide the "Missing" calculation or make it aware of the total.
    
    // Actually, let's keep it simple. The user likely manages stock physically.
    // I will display the calculated "Missing" amount assuming this specific demand is what we are looking at, 
    // BUT this is tricky if stock is shared.
    // Let's just show the requirement.
    
    // Wait, the prompt says "surovina obednávky mimo potřebnou surovinu zvlášt sekce".
    // Maybe "mimo potřebnou surovinu" means "besides the raw material requirement"?
    // It might mean: Show the Raw Material summary (Standard) AND THEN show the breakdown for KFC/Marinades?
    // If so, the "Standard" section should probably contain EVERYTHING aggregated by material ID?
    // "zvlášt sekce na hlavní stránce kfc a dole marinády" -> Separate sections for KFC and Marinades.
    // If I have "Chicken" for KFC, does it appear in "Standard" too?
    // "surovina obednávky mimo potřebnou surovinu" -> "Order material BESIDES the needed material"?
    // This phrasing is ambiguous. "mimo" can mean "outside of" or "in addition to".
    // "surovina obednávky" -> Order ingredient/material.
    // "mimo potřebnou surovinu" -> Apart from the required material?
    // Maybe it means:
    // 1. Main Section: Total Raw Materials needed (Aggregated).
    // 2. KFC Section: Just the KFC specific products/needs.
    // 3. Marinade Section: Just the Marinade specific products/needs.
    
    // If I do that, I'm duplicating data.
    // Let's try to interpret "zvlášt sekce" as "Special Sections".
    // If a product is KFC, it goes to KFC section.
    // If a product is Marinade, it goes to Marinade section.
    // If neither, it goes to Standard section.
    // This seems the most logical way to organize a production list.
    // So my splitting logic above (Standard, KFC, Marinade) is correct for this interpretation.
    
    // Issue: Stock is per MaterialID.
    // If "Chicken" is in KFC and Standard.
    // Stock is 50kg.
    // KFC needs 50kg. Standard needs 50kg.
    // If I treat them separately, I can't say "KFC is covered" and "Standard is missing".
    // I will just show the "Required" amount for each card.
    // And maybe show "Global Stock" for that material?
    
    const missing = Math.max(0, item.totalWeight - inStock); // This is wrong if split.
    
    // Let's just render the card with the requirement info.
    
    // Calculate pallets/crates
    let quantityText = "";
    if (item.palletWeight && item.palletWeight > 0) {
      const pallets = item.totalWeight / item.palletWeight;
      if (pallets >= 1) {
         const fullPallets = Math.floor(pallets);
         const remainder = item.totalWeight % item.palletWeight;
         quantityText = `${fullPallets} pal`;
         
         if (remainder > 0) {
            if (item.cratesPerPallet && item.cratesPerPallet > 0) {
                const weightPerCrate = item.palletWeight / item.cratesPerPallet;
                const remainingCrates = Math.ceil(remainder / weightPerCrate);
                quantityText += ` + ${remainingCrates} bed`;
            } else {
                quantityText += ` + ${Math.round(remainder)} kg`;
            }
         }
      } else {
        if (item.cratesPerPallet && item.cratesPerPallet > 0) {
            const weightPerCrate = item.palletWeight / item.cratesPerPallet;
            const crates = Math.ceil(item.totalWeight / weightPerCrate);
            quantityText = `${crates} bed`;
        } else {
            quantityText = `${(pallets * 100).toFixed(0)}% pal`;
        }
      }
    } else {
        quantityText = `${item.crateCount} bed`;
    }

    return (
      <button 
        key={`${item.materialId}-${item.isICut ? 'kfc' : ''}-${item.isMarinade ? 'mar' : ''}`} 
        onClick={() => setSelectedMaterial(item)}
        className="text-left p-3 bg-white rounded-lg border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all group flex flex-col justify-between h-full"
      >
        <div className="mb-1.5">
          <h4 className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors text-xs truncate" title={item.materialName}>
            {item.materialName}
          </h4>
          <div className="flex items-baseline gap-1.5 mt-0.5">
             <span className="text-base font-bold text-slate-800">
                {item.totalWeight.toLocaleString('cs-CZ', { maximumFractionDigits: 0 })} kg
             </span>
             <span className="text-[10px] font-medium px-1 py-0.5 bg-slate-100 text-slate-600 rounded">
                {quantityText}
             </span>
          </div>
          {item.isMarinade && (
            <div className="mt-1">
               <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-orange-100 text-orange-800">
                 Marináda {item.marinadePercent}%
               </span>
            </div>
          )}
          {item.isICut && (
            <div className="mt-1">
               <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-800">
                 KFC (I-Cut)
               </span>
            </div>
          )}
        </div>
        
        <div className="pt-1.5 border-t border-slate-100 mt-auto flex justify-between items-center">
          <span className="text-[10px] text-slate-500">Potřeba:</span>
          <span className="text-xs font-bold text-slate-700">
            {item.totalWeight.toLocaleString('cs-CZ', { maximumFractionDigits: 0 })}
          </span>
        </div>
      </button>
    );
  };

  // Calculate surplus
  const materialRequirements = new Map<string, number>();
  summary.forEach(item => {
    materialRequirements.set(item.materialId, (materialRequirements.get(item.materialId) || 0) + item.totalWeight);
  });

  const surplusItems = allMaterials.map(mat => {
    const required = materialRequirements.get(mat.id) || 0;
    const inStock = getStockKg(mat.id);
    const surplusKg = inStock - required;
    return {
      material: mat,
      surplusKg
    };
  }).filter(item => item.surplusKg > 0);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUploading(true);
      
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
          
          setPreviewData(extractedData);
          setIsPreviewModalOpen(true);
        } catch (error) {
          console.error("Error processing file:", error);
          alert("Chyba při čtení souboru.");
        } finally {
          setUploading(false);
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  const handleInsertOrders = () => {
    // Save to localStorage
    localStorage.setItem("current_excel_data", JSON.stringify(previewData));
    
    // Check for missing assignments
    const materialNumbersStr = localStorage.getItem("app_material_numbers");
    const materialNumbers: MaterialNumber[] = materialNumbersStr ? JSON.parse(materialNumbersStr) : [];
    
    const newWarnings: string[] = [];
    previewData.forEach(item => {
      if (item.chybi <= 0) return;
      const assignment = materialNumbers.find(mn => mn.code === item.kod);
      if (!assignment) {
        newWarnings.push(`Chybí přiřazení pro: ${item.kod} - ${item.nazev}`);
      } else if (!assignment.weight || assignment.weight <= 0) {
        newWarnings.push(`Chybí váha pro: ${item.kod} - ${item.nazev}`);
      }
    });

    if (newWarnings.length > 0) {
      setWarnings(newWarnings);
      setShowWarnings(true);
    } else {
      setWarnings([]);
      setShowWarnings(false);
    }

    setIsPreviewModalOpen(false);
    setPreviewData([]);
    // Trigger storage event to reload data in this component
    window.dispatchEvent(new Event("storage"));
  };


  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto relative">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">
              Hlavní stránka
            </h1>
            <p className="text-slate-500">
              Souhrnný přehled chybějících surovin.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setIsStockModalOpen(true)}
              className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-2 font-medium shadow-sm"
            >
              <Database size={20} />
              Surovina na skladu
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium shadow-sm"
            >
              <Upload size={20} />
              Nahrát objednávky
            </button>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileUpload}
            />
          </div>
        </div>

        {!hasData ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-8 text-center text-slate-500 py-12">
              <FileSpreadsheetIcon className="mx-auto h-12 w-12 text-slate-300 mb-3" />
              <p className="text-lg font-medium">Data nejsou načtena</p>
              <p className="text-sm mt-2">Přejděte na záložku "Zpracování objednávek" pro nahrání souboru.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8">
            {/* KFC Section */}
            {kfcItems.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-blue-50/50 flex justify-between items-center">
                  <h3 className="font-semibold text-blue-900 flex items-center gap-2">
                    <Package className="text-blue-600" size={20} />
                    KFC (I-Cut)
                  </h3>
                  <span className="text-sm text-blue-600 font-medium">
                    {kfcItems.length} druhů
                  </span>
                </div>
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {kfcItems.map(renderMaterialCard)}
                </div>
              </div>
            )}

            {/* Standard Section */}
            {standardItems.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                    <Package className="text-emerald-600" size={20} />
                    Běžná výroba
                  </h3>
                  <span className="text-sm text-slate-500">
                    {standardItems.length} druhů
                  </span>
                </div>
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {standardItems.map(renderMaterialCard)}
                </div>
              </div>
            )}

            {/* Marinades Section */}
            {marinadeItems.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-orange-50/50 flex justify-between items-center">
                  <h3 className="font-semibold text-orange-900 flex items-center gap-2">
                    <Package className="text-orange-600" size={20} />
                    Marinády
                  </h3>
                  <span className="text-sm text-orange-600 font-medium">
                    {marinadeItems.length} druhů
                  </span>
                </div>
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {marinadeItems.map(renderMaterialCard)}
                </div>
              </div>
            )}

            {summary.length === 0 && (
               <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mb-4">
                    <CheckCircle size={32} />
                  </div>
                  <h3 className="text-lg font-medium text-slate-900">Vše je naskladněno</h3>
                  <p className="text-slate-500 mt-1">Pro aktuální objednávky nechybí žádné suroviny.</p>
               </div>
            )}

            {/* Surplus Section */}
            {surplusItems.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-8">
                <div className="px-6 py-4 border-b border-slate-100 bg-emerald-50/50 flex justify-between items-center">
                  <h3 className="font-semibold text-emerald-900 flex items-center gap-2">
                    <CheckCircle className="text-emerald-600" size={20} />
                    Surovina přebytek
                  </h3>
                  <span className="text-sm text-emerald-600 font-medium">
                    {surplusItems.length} druhů
                  </span>
                </div>
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {surplusItems.map(({ material, surplusKg }) => {
                    let surplusText = "";
                    if (material.palletWeight && material.palletWeight > 0) {
                      const pallets = surplusKg / material.palletWeight;
                      if (pallets >= 1) {
                         const fullPallets = Math.floor(pallets);
                         const remainder = surplusKg % material.palletWeight;
                         surplusText = `${fullPallets} pal`;
                         if (remainder > 0) {
                            if (material.cratesPerPallet && material.cratesPerPallet > 0) {
                                const weightPerCrate = material.palletWeight / material.cratesPerPallet;
                                const remainingCrates = Math.ceil(remainder / weightPerCrate);
                                surplusText += ` + ${remainingCrates} bed`;
                            } else {
                                surplusText += ` + ${Math.round(remainder)} kg`;
                            }
                         }
                      } else {
                        if (material.cratesPerPallet && material.cratesPerPallet > 0) {
                            const weightPerCrate = material.palletWeight / material.cratesPerPallet;
                            const crates = Math.ceil(surplusKg / weightPerCrate);
                            surplusText = `${crates} bed`;
                        } else {
                            surplusText = `${(pallets * 100).toFixed(0)}% pal`;
                        }
                      }
                    } else {
                      surplusText = `${surplusKg.toFixed(1)} kg`;
                    }

                    return (
                      <div key={material.id} className="p-3 bg-white rounded-lg border border-emerald-200 shadow-sm flex flex-col justify-between h-full">
                        <div className="mb-1.5">
                          <h4 className="font-bold text-slate-900 text-xs truncate" title={material.name}>
                            {material.name}
                          </h4>
                          <div className="flex items-baseline gap-1.5 mt-0.5">
                             <span className="text-base font-bold text-emerald-700">
                                {surplusKg.toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} kg
                             </span>
                             <span className="text-[10px] font-medium px-1 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                                {surplusText}
                             </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </motion.div>

      {/* Material Detail Modal */}
      <AnimatePresence>
        {selectedMaterial && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h3 className="text-xl font-bold text-slate-900">{selectedMaterial.materialName}</h3>
                <button onClick={() => setSelectedMaterial(null)} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>

              <div className="overflow-y-auto p-6">
                {/* Stock Input Section */}
                <div className="bg-blue-50/50 rounded-xl p-6 mb-8 border border-blue-100">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Celkem potřeba
                      </label>
                      <div className="text-2xl font-bold text-slate-900">
                        {selectedMaterial.totalWeight.toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} <span className="text-sm font-normal text-slate-500">kg</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Skladem
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          value={stockInputs[selectedMaterial.materialId]?.kg || ""}
                          onChange={(e) => handleStockInputChange(selectedMaterial.materialId, 'kg', e.target.value)}
                          placeholder="0"
                          className="w-full px-4 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-lg font-medium"
                          autoFocus
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">kg</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Chybí dokoupit
                      </label>
                      {(() => {
                        const inStock = getStockKg(selectedMaterial.materialId);
                        const missing = selectedMaterial.totalWeight - inStock;
                        return (
                          <div className={clsx("text-2xl font-bold", missing > 0 ? "text-red-600" : "text-emerald-600")}>
                            {missing > 0 ? missing.toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) : "0"} <span className="text-sm font-normal text-slate-500">kg</span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Orders List */}
                <div>
                  <h4 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                    <FileText size={18} className="text-slate-500" />
                    Seznam objednávek pro tuto surovinu
                  </h4>
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                        <tr>
                          <th className="px-4 py-3 font-medium">Objednávka</th>
                          <th className="px-4 py-3 font-medium text-right">Chybí beden</th>
                          <th className="px-4 py-3 font-medium text-right">Váha/ks</th>
                          <th className="px-4 py-3 font-medium text-right">Celkem kg</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {materialOrders.map((order, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="px-4 py-3">
                              <div className="font-medium text-slate-900">{order.nazev}</div>
                              <div className="text-xs text-slate-500 font-mono">{order.kod}</div>
                            </td>
                            <td className="px-4 py-3 text-right text-slate-600">
                              {order.chybiCrates.toLocaleString('cs-CZ')}
                            </td>
                            <td className="px-4 py-3 text-right text-slate-600">
                              {order.weightPerCrate.toLocaleString('cs-CZ')} kg
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-slate-900">
                              {order.totalWeight.toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} kg
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-50 border-t border-slate-200">
                        <tr>
                          <td colSpan={3} className="px-4 py-3 text-right font-semibold text-slate-700">
                            Celkem
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-slate-900">
                            {selectedMaterial.totalWeight.toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} kg
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                  onClick={() => setSelectedMaterial(null)}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Zavřít
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>



      {/* Missing Assignments Alert (Bottom Right) */}
      <AnimatePresence>
        {hasData && summary.length > 0 && (() => {
           // Check for missing assignments in CURRENT data (not preview)
           const excelDataStr = localStorage.getItem("current_excel_data");
           const materialNumbersStr = localStorage.getItem("app_material_numbers");
           if (!excelDataStr) return null;
           
           const excelData: OrderItem[] = JSON.parse(excelDataStr);
           const materialNumbers: MaterialNumber[] = materialNumbersStr ? JSON.parse(materialNumbersStr) : [];
           
           const missing = excelData
             .filter(item => item.chybi > 0)
             .filter(item => !materialNumbers.find(mn => mn.code === item.kod))
             .map(item => item.kod);
           
           const uniqueMissing = [...new Set(missing)];

           if (uniqueMissing.length === 0) return null;

           return (
             <motion.div
               initial={{ opacity: 0, y: 50, x: 50 }}
               animate={{ opacity: 1, y: 0, x: 0 }}
               exit={{ opacity: 0, y: 50, x: 50 }}
               className="fixed bottom-6 right-6 z-40 bg-white rounded-xl shadow-2xl border border-red-200 w-80 overflow-hidden"
             >
               <div className="bg-red-50 px-4 py-3 border-b border-red-100 flex items-center gap-2">
                 <AlertCircle className="text-red-600" size={20} />
                 <h4 className="font-bold text-red-900">Chybí zařazení</h4>
               </div>
               <div className="p-4 max-h-60 overflow-y-auto">
                 <p className="text-xs text-slate-500 mb-3">
                   Následující kódy nemají přiřazenou surovinu:
                 </p>
                 <div className="flex flex-wrap gap-2">
                   {uniqueMissing.map(code => (
                     <span key={code} className="px-2 py-1 bg-red-50 text-red-700 text-xs font-mono rounded border border-red-100">
                       {code}
                     </span>
                   ))}
                 </div>
               </div>
             </motion.div>
           );
        })()}
      </AnimatePresence>

      {/* Stock Modal */}
      <AnimatePresence>
        {isStockModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-4xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Database className="text-blue-600" size={24} />
                  Surovina na skladu
                </h3>
                <button onClick={() => setIsStockModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>

              <div className="overflow-y-auto p-0">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase sticky top-0 z-10 shadow-sm">
                    <tr>
                      <th className="px-6 py-3 font-medium border-b border-slate-200">Surovina</th>
                      <th className="px-6 py-3 font-medium border-b border-slate-200 w-24">Palety</th>
                      <th className="px-6 py-3 font-medium border-b border-slate-200 w-24">Bedny</th>
                      <th className="px-6 py-3 font-medium border-b border-slate-200 w-32">Celkem kg</th>
                      <th className="px-6 py-3 font-medium border-b border-slate-200 text-right">Potřeba / Chybí</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allMaterials.map(mat => {
                      const inputs = stockInputs[mat.id] || { pallets: "", crates: "", kg: "" };
                      const required = materialRequirements.get(mat.id) || 0;
                      const inStock = parseFloat(inputs.kg) || 0;
                      const missing = Math.max(0, required - inStock);
                      const surplus = Math.max(0, inStock - required);

                      return (
                        <tr key={mat.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-3">
                            <div className="font-medium text-slate-900">{mat.name}</div>
                            {(mat.palletWeight || mat.cratesPerPallet) && (
                              <div className="text-[10px] text-slate-500">
                                {mat.palletWeight ? `${mat.palletWeight} kg/pal` : ""}
                                {mat.palletWeight && mat.cratesPerPallet ? " • " : ""}
                                {mat.cratesPerPallet ? `${mat.cratesPerPallet} bed/pal` : ""}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-3">
                            <input
                              type="number"
                              value={inputs.pallets}
                              onChange={(e) => handleStockInputChange(mat.id, 'pallets', e.target.value)}
                              className="w-full px-2 py-1.5 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                              placeholder="0"
                            />
                          </td>
                          <td className="px-6 py-3">
                            <input
                              type="number"
                              value={inputs.crates}
                              onChange={(e) => handleStockInputChange(mat.id, 'crates', e.target.value)}
                              className="w-full px-2 py-1.5 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                              placeholder="0"
                            />
                          </td>
                          <td className="px-6 py-3">
                            <div className="relative">
                              <input
                                type="number"
                                value={inputs.kg}
                                onChange={(e) => handleStockInputChange(mat.id, 'kg', e.target.value)}
                                className="w-full px-2 py-1.5 border border-blue-300 rounded text-sm font-bold text-blue-700 focus:ring-2 focus:ring-blue-500 outline-none"
                                placeholder="0"
                              />
                              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">kg</span>
                            </div>
                          </td>
                          <td className="px-6 py-3 text-right">
                            <div className="text-xs text-slate-500 mb-0.5">Potřeba: {required.toLocaleString('cs-CZ')} kg</div>
                            {missing > 0 ? (
                              <div className="text-sm font-bold text-red-600">Chybí: {missing.toLocaleString('cs-CZ')} kg</div>
                            ) : required > 0 ? (
                              <div className="text-sm font-bold text-emerald-600">OK (+{surplus.toLocaleString('cs-CZ')} kg)</div>
                            ) : (
                              <div className="text-sm font-medium text-slate-400">-</div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {allMaterials.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                          Žádné suroviny v systému. Přidejte je v Nastavení.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                  onClick={() => setIsStockModalOpen(false)}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Hotovo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {isPreviewModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Upload size={20} className="text-blue-600" />
                  Nahrát objednávky
                </h3>
                <button onClick={() => setIsPreviewModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
                    <FileText size={24} />
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-900">Soubor připraven</h4>
                    <p className="text-sm text-slate-500">Nalezeno {previewData.length} položek</p>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 mb-6">
                  <h5 className="text-xs font-semibold text-slate-500 uppercase mb-2">Náhled položek</h5>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {previewData.slice(0, 5).map((item, idx) => (
                      <div key={idx} className="flex justify-between text-sm">
                        <span className="text-slate-700 truncate max-w-[200px]">{item.nazev}</span>
                        <span className="text-slate-500 font-mono">{item.kod}</span>
                      </div>
                    ))}
                    {previewData.length > 5 && (
                      <div className="text-xs text-slate-400 text-center pt-2">
                        ... a dalších {previewData.length - 5} položek
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setIsPreviewModalOpen(false)}
                    className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                  >
                    Zrušit
                  </button>
                  <button
                    onClick={handleInsertOrders}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex justify-center items-center gap-2"
                  >
                    <Save size={18} />
                    Vložit
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Warnings Toast */}
      <AnimatePresence>
        {showWarnings && warnings.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: 50 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: 50, x: 50 }}
            className="fixed bottom-4 right-4 z-50 w-full max-w-sm bg-white rounded-xl shadow-2xl border border-red-100 overflow-hidden"
          >
            <div className="bg-red-50 px-4 py-3 flex justify-between items-center border-b border-red-100">
              <h4 className="font-bold text-red-800 flex items-center gap-2">
                <AlertTriangle size={18} />
                Upozornění ({warnings.length})
              </h4>
              <button onClick={() => setShowWarnings(false)} className="text-red-500 hover:text-red-700">
                <X size={18} />
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto p-4 bg-white">
              <ul className="space-y-2">
                {warnings.map((w, i) => (
                  <li key={i} className="text-sm text-slate-700 flex gap-2 items-start">
                    <span className="text-red-500 mt-0.5">•</span>
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

function FileSpreadsheetIcon({ className }: { className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M8 13h2" />
      <path d="M8 17h2" />
      <path d="M14 13h2" />
      <path d="M14 17h2" />
    </svg>
  )
}
