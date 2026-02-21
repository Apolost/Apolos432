import { useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { Dashboard } from "./components/Dashboard";
import { OrderProcessing } from "./components/OrderProcessing";
import { Settings } from "./components/Settings";

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 overflow-y-auto h-screen w-full pt-16 md:pt-0">
        {activeTab === "dashboard" && <Dashboard />}
        {activeTab === "order-processing" && <OrderProcessing />}
        {activeTab === "settings" && <Settings />}
      </main>
    </div>
  );
}
