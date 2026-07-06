import React, { useState, useEffect, useRef } from "react";
import { INITIAL_METRICS, INITIAL_DISTRICTS, INITIAL_SCENARIOS } from "./data";
import { CommunityMetric, District, Scenario, SimulationResult, ChatMessage, Comment } from "./types";
import MetricCard from "./components/MetricCard";
import DistrictMap from "./components/DistrictMap";
import { 
  Brain, 
  Layers, 
  Activity, 
  Send, 
  Plus, 
  AlertTriangle, 
  Heart, 
  MessageSquare, 
  DollarSign, 
  Users, 
  CheckCircle, 
  HelpCircle, 
  FileText, 
  Sparkles, 
  RefreshCw, 
  Sliders, 
  X, 
  ChevronRight, 
  ChevronDown, 
  Award,
  TrendingUp,
  BookmarkCheck,
  ShieldCheck,
  Info
} from "lucide-react";

export default function App() {
  // --- Core State ---
  const [metrics, setMetrics] = useState<CommunityMetric[]>(INITIAL_METRICS);
  const [districts, setDistricts] = useState<District[]>(INITIAL_DISTRICTS);
  const [selectedDistrict, setSelectedDistrict] = useState<District | null>(INITIAL_DISTRICTS[0]);
  const [scenarios, setScenarios] = useState<Scenario[]>(INITIAL_SCENARIOS);
  
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<"map" | "simulator" | "registry">("map");
  
  // API connection status
  const [apiStatus, setApiStatus] = useState<{ status: string; message: string }>({
    status: "checking",
    message: "Verifying connection to the Gemini Intelligence Hub..."
  });

  // Selected metric details modal/sidebar
  const [selectedMetric, setSelectedMetric] = useState<CommunityMetric | null>(null);

  // --- Decision Simulator Form State ---
  const [formTitle, setFormTitle] = useState("");
  const [formDistrict, setFormDistrict] = useState(INITIAL_DISTRICTS[0].id);
  const [formDescription, setFormDescription] = useState("");
  const [formBudget, setFormBudget] = useState(500000);
  const [formGoals, setFormGoals] = useState<string[]>(["Sustainability & Climate"]);
  const [formFeedbackWeight, setFormFeedbackWeight] = useState(70);
  const [formSpeed, setFormSpeed] = useState<"Slow" | "Medium" | "Fast">("Medium");
  const [formStakeholders, setFormStakeholders] = useState(true);
  
  // Simulation outcome loader/holder
  const [isSimulating, setIsSimulating] = useState(false);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [simError, setSimError] = useState<string | null>(null);

  // --- Public Registry & Comments State ---
  const [expandedScenarioId, setExpandedScenarioId] = useState<string | null>("sample-1");
  const [commentText, setCommentText] = useState("");
  const [commentRole, setCommentRole] = useState<"Citizen" | "Stakeholder" | "Council Member" | "Planner">("Citizen");

  // --- AI Planning Assistant (Chat) State ---
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hello! I am your AI Decision Intelligence Companion. You can ask me how to resolve complex transit issues, optimize waste management, design green infrastructure, or evaluate community feedback. Try picking a prompt below or draft your questions!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // --- Initial Checkouts ---
  useEffect(() => {
    fetch("/api/status")
      .then((res) => {
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error("Server response is not JSON");
        }
        return res.json();
      })
      .then((data) => setApiStatus(data))
      .catch(() => setApiStatus({ 
        status: "missing_key", 
        message: "Network error checking Gemini connection status." 
      }));
  }, []);

  // Auto scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // --- Handlers & Helpers ---
  const handleToggleGoal = (goalName: string) => {
    if (formGoals.includes(goalName)) {
      setFormGoals(formGoals.filter(g => g !== goalName));
    } else {
      setFormGoals([...formGoals, goalName]);
    }
  };

  const handleRunSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formDescription.trim()) {
      setSimError("Please provide a title and detailed description of the project scenario.");
      return;
    }

    setIsSimulating(true);
    setSimError(null);
    setSimResult(null);

    try {
      const response = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formTitle,
          description: formDescription,
          district: formDistrict,
          budget: formBudget,
          goals: formGoals,
          variables: {
            citizenFeedbackWeight: formFeedbackWeight,
            implementationSpeed: formSpeed,
            stakeholderInvolvement: formStakeholders
          }
        })
      });

      if (!response.ok) {
        throw new Error(await response.text() || "Failed to simulate policy.");
      }

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("The simulation server is currently initializing or busy. Please try again in a few seconds.");
      }

      const result = await response.json();
      setSimResult(result);
    } catch (err: any) {
      console.error(err);
      setSimError(err?.message || "An unexpected error occurred during prediction analysis.");
    } finally {
      setIsSimulating(false);
    }
  };

  const handlePublishScenario = () => {
    if (!simResult) return;

    const targetDistrictObj = districts.find(d => d.id === formDistrict);
    const districtName = targetDistrictObj ? targetDistrictObj.name : "City-wide";

    const newScenario: Scenario = {
      id: "custom-" + Date.now(),
      title: formTitle,
      description: formDescription,
      district: formDistrict,
      budget: formBudget,
      goals: formGoals,
      variables: {
        citizenFeedbackWeight: formFeedbackWeight,
        implementationSpeed: formSpeed,
        stakeholderInvolvement: formStakeholders,
      },
      status: "Simulated",
      createdAt: new Date().toISOString(),
      likes: 1,
      result: simResult,
      comments: []
    };

    setScenarios([newScenario, ...scenarios]);
    setExpandedScenarioId(newScenario.id);
    setActiveTab("registry");
    
    // Reset form after publishing
    setFormTitle("");
    setFormDescription("");
    setSimResult(null);
  };

  const handleLikeScenario = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setScenarios(scenarios.map(s => {
      if (s.id === id) {
        return { ...s, likes: s.likes + 1 };
      }
      return s;
    }));
  };

  const handleAddComment = (scenarioId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    // Direct sentiment simulation based on simple trigger words
    const lowerText = commentText.toLowerCase();
    let sentiment: "positive" | "neutral" | "negative" = "neutral";
    if (lowerText.includes("great") || lowerText.includes("excellent") || lowerText.includes("love") || lowerText.includes("support") || lowerText.includes("perfect")) {
      sentiment = "positive";
    } else if (lowerText.includes("worry") || lowerText.includes("bad") || lowerText.includes("protest") || lowerText.includes("protests") || lowerText.includes("high cost") || lowerText.includes("expensive")) {
      sentiment = "negative";
    }

    const newComment: Comment = {
      id: "comment-" + Date.now(),
      author: commentRole === "Citizen" ? "Local Citizen" : commentRole + " Agent",
      role: commentRole,
      text: commentText,
      createdAt: new Date().toISOString(),
      sentiment
    };

    setScenarios(scenarios.map(s => {
      if (s.id === scenarioId) {
        return {
          ...s,
          comments: [...s.comments, newComment]
        };
      }
      return s;
    }));

    setCommentText("");
  };

  // Run a scenario approval (merges simulated benefits into current indexes!)
  const handleApproveScenario = (scenario: Scenario, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!scenario.result) return;

    // Calculate new core community indicators
    const metricsAdjustment = scenario.result.predictedMetrics;
    setMetrics(metrics.map(m => {
      const adjustment = metricsAdjustment[m.id as keyof typeof metricsAdjustment] || 0;
      // Clamp metric value between 0 and 100
      const newValue = Math.min(100, Math.max(0, m.value + Math.round(adjustment * 0.4))); // 40% proportional impact to represent slow evolution
      return {
        ...m,
        value: newValue,
        trend: adjustment > 0 ? "up" : adjustment < 0 ? "down" : "stable"
      };
    }));

    // Update district indicators
    setDistricts(districts.map(d => {
      if (d.id === scenario.district) {
        const dSustainability = Math.min(100, Math.max(0, d.sustainability + (metricsAdjustment.sustainability || 0)));
        const dMobility = Math.min(100, Math.max(0, d.mobility + (metricsAdjustment.mobility || 0)));
        const dSafety = Math.min(100, Math.max(0, d.safety + (metricsAdjustment.safety || 0)));
        const dWellness = Math.min(100, Math.max(0, d.wellness + (metricsAdjustment.wellness || 0)));
        const dEconomicGrowth = Math.min(100, Math.max(0, d.economicGrowth + (metricsAdjustment.economicGrowth || 0)));
        
        // Append program to list
        const programTitle = scenario.title.length > 25 ? scenario.title.substring(0, 25) + "..." : scenario.title;
        const updatedPrograms = d.activePrograms.includes(programTitle) 
          ? d.activePrograms 
          : [...d.activePrograms, programTitle];

        return {
          ...d,
          sustainability: dSustainability,
          mobility: dMobility,
          safety: dSafety,
          wellness: dWellness,
          economicGrowth: dEconomicGrowth,
          activePrograms: updatedPrograms,
          anomalies: d.anomalies ? d.anomalies.filter(a => !a.toLowerCase().includes("transit") || dMobility > 45) : [] // Clear some traffic anomalies on mobility improvement
        };
      }
      return d;
    }));

    // Mark as approved in registry
    setScenarios(scenarios.map(s => {
      if (s.id === scenario.id) {
        return { ...s, status: "Approved" };
      }
      return s;
    }));

    // Alert completion
    alert(`Success! Civic Proposal "${scenario.title}" has been formally approved by the Municipal Council. Live community telemetry is updating!`);
  };

  const handleSendChatMessage = async (customText?: string) => {
    const textToSend = customText || chatInput;
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: "user-" + Date.now(),
      role: "user",
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMsg]);
    if (!customText) setChatInput("");
    setIsChatLoading(true);

    try {
      // Package message history
      const historyPayload = chatMessages
        .filter(m => m.id !== "welcome")
        .map(m => ({
          role: m.role,
          content: m.content
        }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload
        })
      });

      if (!response.ok) {
        throw new Error("Failed to reach decision companion.");
      }

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("The assistant server is currently busy or initializing. Please try again in a few seconds.");
      }

      const data = await response.json();
      
      const assistantMsg: ChatMessage = {
        id: "assistant-" + Date.now(),
        role: "assistant",
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      
      setChatMessages(prev => [...prev, assistantMsg]);
    } catch (error: any) {
      console.error(error);
      const errorMsg: ChatMessage = {
        id: "error-" + Date.now(),
        role: "assistant",
        content: "I apologize, but I encountered an error communicating with the decision support server. Please make sure the server script is active or check your Gemini credentials.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const samplePrompts = [
    "Draft a transit corridor proposal for District A.",
    "How to reduce greenhouse emissions in the Industrial zone?",
    "Strategies to improve safety & community wellness?",
    "Explain standard trade-offs of fast-tracking civic builds."
  ];

  return (
    <div className="min-h-screen bg-[#0b0f19] text-gray-200 font-sans selection:bg-indigo-500 selection:text-white pb-12">
      
      {/* 1. TOP HEADER NAVIGATION BAR */}
      <header className="border-b border-gray-900 bg-[#0d1322] sticky top-0 z-40 backdrop-blur-md bg-opacity-95 px-4 lg:px-8 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
        
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg animate-pulse">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-white tracking-tight">CivicIntelligence</h1>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <p className="text-[10px] font-mono text-indigo-400 font-semibold uppercase tracking-wider">
              Urban Predictive Intelligence & Civic Cohesion Board
            </p>
          </div>
        </div>

        {/* Server Status Indicators */}
        <div className="flex items-center gap-3 text-xs">
          {apiStatus.status === "configured" ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono">
              <ShieldCheck className="w-4 h-4" />
              <span>Gemini Engine Active</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono" title={apiStatus.message}>
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Simulating Offline Mode</span>
            </div>
          )}

          <div className="bg-gray-950 border border-gray-800 rounded-lg p-1 flex">
            <button
              onClick={() => setActiveTab("map")}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-all duration-200 ${
                activeTab === "map" ? "bg-indigo-600 text-white shadow" : "text-gray-400 hover:text-white"
              }`}
            >
              Spatial Feed
            </button>
            <button
              onClick={() => setActiveTab("simulator")}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-all duration-200 ${
                activeTab === "simulator" ? "bg-indigo-600 text-white shadow" : "text-gray-400 hover:text-white"
              }`}
            >
              Scenario Builder
            </button>
            <button
              onClick={() => setActiveTab("registry")}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-all duration-200 ${
                activeTab === "registry" ? "bg-indigo-600 text-white shadow text-nowrap" : "text-gray-400 hover:text-white text-nowrap"
              }`}
            >
              Civic Registry ({scenarios.length})
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 lg:px-8 mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* 2. CORE KEY COMMUNITY METRICS ROW - SPANS FULL WIDTH (12 COLS) */}
        <section className="lg:col-span-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {metrics.map((m) => (
            <MetricCard 
              key={m.id} 
              metric={m} 
              onSelectInfo={() => setSelectedMetric(m)} 
            />
          ))}
        </section>

        {/* 3. DYNAMIC METRIC DETAILS DRAWER / DETAILS PORTAL (Rendered inside metrics area conditionally) */}
        {selectedMetric && (
          <section className="lg:col-span-12 bg-[#0d1322] border border-indigo-950/60 rounded-xl p-5 relative overflow-hidden transition-all duration-300">
            <button 
              onClick={() => setSelectedMetric(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="md:w-1/3">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/10 text-indigo-400 uppercase tracking-wide">
                  Sensor Framework Details
                </span>
                <h3 className="text-xl font-extrabold text-white mt-2 flex items-center gap-2">
                  {selectedMetric.name} Sensor Aggregator
                </h3>
                <p className="text-sm text-gray-400 mt-2 leading-relaxed">
                  Calculated dynamically from community IoT nodes, transit transponders, citizen polls, and carbon telemetry.
                </p>
                <div className="mt-4 bg-gray-950 border border-gray-900 rounded p-3">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-500">Live Telemetry Rate:</span>
                    <span className="text-emerald-400">98.4% Operational</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono mt-1">
                    <span className="text-gray-500">Data Source:</span>
                    <span className="text-gray-300">Consolidated Public API</span>
                  </div>
                </div>
              </div>
              <div className="md:w-2/3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-gray-950/60 border border-gray-900 rounded-lg p-4">
                  <h4 className="text-xs font-bold font-mono text-indigo-400 uppercase tracking-wide mb-1.5">
                    Strategic Targets
                  </h4>
                  <ul className="text-xs space-y-1.5 text-gray-300">
                    <li>• Attain 85% score within next 3 quarters.</li>
                    <li>• Minimize variance between different districts to below 15%.</li>
                    <li>• Align local zoning approvals strictly to these sustainability indicators.</li>
                  </ul>
                </div>
                <div className="bg-gray-950/60 border border-gray-900 rounded-lg p-4">
                  <h4 className="text-xs font-bold font-mono text-indigo-400 uppercase tracking-wide mb-1.5">
                    How to Improve This Metric
                  </h4>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Utilize the <strong className="text-indigo-400 cursor-pointer hover:underline" onClick={() => { setActiveTab("simulator"); setSelectedMetric(null); }}>Scenario Simulator</strong> tab to design clean public transit corridors, microgrids, wellness clinics, or economic zones. Approved plans push positive feedback metrics directly into this dashboard!
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 4. LEFT SECTOR: ACTIVE TAB WORKSPACE (8 COLS ON DESKTOP) */}
        <section className="lg:col-span-8 flex flex-col gap-6">

          {/* TAB 1: SPATIAL MAP & SENSORS FEED */}
          {activeTab === "map" && (
            <div className="space-y-6">
              <DistrictMap 
                districts={districts} 
                selectedDistrict={selectedDistrict} 
                onSelectDistrict={setSelectedDistrict} 
              />
              
              {/* Civic Dashboard Action Recommendations */}
              <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <BookmarkCheck className="w-5 h-5 text-indigo-400" />
                    <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-gray-200">
                      Urban Policy Recommendations (Prescriptive AI)
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono text-gray-500">Auto-generated daily</span>
                </div>

                <div className="space-y-3">
                  <div className="p-3 bg-gray-950 border-l-2 border-indigo-500 rounded-r-lg flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5 animate-bounce" />
                    <div>
                      <p className="text-xs font-bold text-gray-200">Congestion Alleviation Required (Downtown Hub)</p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Current Transit & Mobility in Downtown is restricted to <span className="text-rose-400 font-bold">38%</span>. Recommendation: Run a scenario simulating <strong>Adaptive Clean-Transit Corridors</strong> to pedestrianize central delivery paths.
                      </p>
                    </div>
                  </div>

                  <div className="p-3 bg-gray-950 border-l-2 border-emerald-500 rounded-r-lg flex items-start gap-3">
                    <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-gray-200">Carbon Scrubbing Success (West Innovation Zone)</p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Sustainability & Climate is performing strongly at <span className="text-emerald-400 font-bold">80%</span> due to the Micro-Grid trial. Consider cloning this zoning paradigm to <strong>East Residential</strong>.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SCENARIO DECISION SIMULATOR (SANDBOX) */}
          {activeTab === "simulator" && (
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 lg:p-6 shadow-xl space-y-6">
              
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-indigo-400" />
                    <h2 className="text-xl font-bold text-white tracking-tight">AI Scenario Decision Sandbox</h2>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Describe a proposed zoning change, community program, or infrastructure project. Our Gemini Decision model predicts multi-index outcomes and provides detailed risk matrix calculations.
                  </p>
                </div>
                <div className="flex items-center gap-1 bg-gray-950 px-2.5 py-1.5 rounded-lg border border-gray-800 text-xs font-mono text-gray-400">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                  <span>Vertex AI Projections</span>
                </div>
              </div>

              <form onSubmit={handleRunSimulation} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-1.5">
                      Proposal / Project Title
                    </label>
                    <input 
                      type="text"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="e.g., Neighborhood Smart Compost & Bio-Refinery"
                      className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 font-sans"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-1.5">
                      Target Municipal District
                    </label>
                    <select 
                      value={formDistrict}
                      onChange={(e) => setFormDistrict(e.target.value)}
                      className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
                    >
                      {districts.map(d => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-1.5">
                    Proposal Description & Intervention Plan
                  </label>
                  <textarea 
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    rows={3}
                    placeholder="Provide realistic details (e.g., location, technology, physical footprint, transport options, or target population) to yield more accurate predictive metrics..."
                    className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 font-sans leading-relaxed"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-xs font-mono text-gray-400 uppercase tracking-wider">
                        Estimated Budget Allocation ($)
                      </label>
                      <span className="text-xs font-mono font-bold text-emerald-400">
                        ${formBudget.toLocaleString()}
                      </span>
                    </div>
                    <input 
                      type="range"
                      min={50000}
                      max={10000000}
                      step={50000}
                      value={formBudget}
                      onChange={(e) => setFormBudget(Number(e.target.value))}
                      className="w-full h-1.5 bg-gray-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                    <div className="flex justify-between text-[10px] text-gray-500 font-mono mt-1">
                      <span>$50K</span>
                      <span>$5M</span>
                      <span>$10M (Cap)</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-1.5">
                      Implementation Speed
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["Slow", "Medium", "Fast"] as const).map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => setFormSpeed(spd)}
                          className={`py-2 text-xs font-mono rounded-lg border transition-all duration-200 ${
                            formSpeed === spd 
                              ? "bg-indigo-600/20 border-indigo-500 text-indigo-400 font-bold" 
                              : "bg-gray-950 border-gray-800 text-gray-400 hover:text-white"
                          }`}
                        >
                          {spd}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Sub Goals selection checkboxes */}
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-2">
                    Primary Community Alignment Goals
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Sustainability & Climate",
                      "Transit & Mobility",
                      "Public Safety & Trust",
                      "Healthcare & Wellness",
                      "Economic Vitality"
                    ].map((goal) => {
                      const isSelected = formGoals.includes(goal);
                      return (
                        <button
                          key={goal}
                          type="button"
                          onClick={() => handleToggleGoal(goal)}
                          className={`px-3 py-1.5 text-xs rounded-full border transition-all duration-200 flex items-center gap-1.5 ${
                            isSelected 
                              ? "bg-indigo-950/80 border-indigo-500 text-white font-medium" 
                              : "bg-gray-950 border-gray-900 text-gray-400 hover:text-white"
                          }`}
                        >
                          {isSelected && <CheckCircle className="w-3.5 h-3.5 text-indigo-400" />}
                          <span>{goal}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Variables & Sliders */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-[11px] font-mono text-gray-400 uppercase tracking-wider">
                        Citizen Feedback Weight
                      </label>
                      <span className="text-xs font-mono text-indigo-400">{formFeedbackWeight}%</span>
                    </div>
                    <input 
                      type="range"
                      min={0}
                      max={100}
                      value={formFeedbackWeight}
                      onChange={(e) => setFormFeedbackWeight(Number(e.target.value))}
                      className="w-full h-1 bg-gray-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>

                  <div className="flex items-center justify-between bg-gray-950 border border-gray-900 rounded-lg p-3">
                    <div>
                      <span className="block text-[11px] font-mono text-gray-300 uppercase tracking-wider">
                        Multi-Stakeholder Board
                      </span>
                      <span className="text-[10px] text-gray-500">Involves external advocacy agencies</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormStakeholders(!formStakeholders)}
                      className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 ${
                        formStakeholders ? "bg-indigo-600" : "bg-gray-800"
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow transition-transform duration-200 ${
                        formStakeholders ? "translate-x-5" : "translate-x-0"
                      }`} />
                    </button>
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="submit"
                    disabled={isSimulating}
                    className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:from-indigo-800 disabled:to-purple-800 text-white font-bold py-3 px-4 rounded-lg shadow-lg text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer"
                  >
                    {isSimulating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Running Predictive Simulations...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Run AI Forecast Model</span>
                      </>
                    )}
                  </button>

                  {simResult && (
                    <button
                      type="button"
                      onClick={handlePublishScenario}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 rounded-lg text-sm transition-all duration-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Post to Registry</span>
                    </button>
                  )}
                </div>
              </form>

              {/* Simulation Failure state */}
              {simError && (
                <div className="bg-rose-500/10 border border-rose-950 rounded-lg p-4 text-xs text-rose-400 flex items-start gap-2 animate-pulse">
                  <AlertTriangle className="w-4.5 h-4.5 text-rose-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Simulation Model Warning</span>
                    <span>{simError}</span>
                  </div>
                </div>
              )}

              {/* SIMULATED RESULTS OVERLAY */}
              {simResult && (
                <div className="border border-indigo-950/60 bg-[#0d1322] rounded-xl p-5 space-y-6 mt-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 uppercase tracking-wide">
                        Simulated Scenario Output
                      </span>
                      <h3 className="text-lg font-bold text-white mt-1.5">
                        Forecast Analysis: {formTitle}
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-mono text-gray-400 uppercase">Estimated Impact Strength</p>
                      <p className="text-sm font-extrabold text-indigo-400 font-mono">HIGH CONFIDENCE</p>
                    </div>
                  </div>

                  {/* Quantitative impact indicators */}
                  <div>
                    <h4 className="text-xs font-semibold font-mono text-gray-400 uppercase tracking-wider mb-3">
                      Predicted Percentage Change in Community Indexes
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                      {Object.entries(simResult.predictedMetrics).map(([key, val]: [string, any]) => {
                        const isPositive = val >= 0;
                        const label = {
                          sustainability: "Eco / Climate",
                          mobility: "Mobility",
                          safety: "Public Safety",
                          wellness: "Wellness",
                          economicGrowth: "Economy"
                        }[key] || key;

                        return (
                          <div key={key} className="bg-gray-950 border border-gray-900 rounded-lg p-3 text-center">
                            <p className="text-[10px] font-mono text-gray-400 uppercase tracking-tight">{label}</p>
                            <p className={`text-xl font-black font-mono mt-1 ${isPositive ? "text-emerald-400" : "text-rose-400"}`}>
                              {isPositive ? "+" : ""}{val}%
                            </p>
                            <div className="w-full bg-gray-900 h-1 rounded-full overflow-hidden mt-2">
                              <div 
                                className={`h-full ${isPositive ? "bg-emerald-500" : "bg-rose-500"}`}
                                style={{ width: `${Math.min(100, Math.abs(val))}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Executive summary statement */}
                  <div className="p-4 bg-indigo-950/20 border border-indigo-950 rounded-lg">
                    <h4 className="text-xs font-semibold font-mono text-indigo-400 uppercase tracking-wide mb-1">
                      Predictive Executive Summary
                    </h4>
                    <p className="text-xs text-gray-300 leading-relaxed font-sans">
                      {simResult.executiveSummary}
                    </p>
                  </div>

                  {/* Pros & Cons list */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-emerald-950/5 border border-emerald-950 rounded-lg p-4">
                      <h4 className="text-xs font-bold font-mono text-emerald-400 uppercase tracking-wide mb-2">
                        Forecasted Advantages (Pros)
                      </h4>
                      <ul className="space-y-1.5">
                        {simResult.pros.map((pro: string, idx: number) => (
                          <li key={idx} className="text-xs text-gray-300 flex items-start gap-1.5">
                            <span className="text-emerald-400 font-bold">•</span>
                            <span>{pro}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-rose-950/5 border border-rose-950 rounded-lg p-4">
                      <h4 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-wide mb-2">
                        Potential Drawbacks / Cons
                      </h4>
                      <ul className="space-y-1.5">
                        {simResult.cons.map((con: string, idx: number) => (
                          <li key={idx} className="text-xs text-gray-300 flex items-start gap-1.5">
                            <span className="text-rose-400 font-bold">•</span>
                            <span>{con}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Risks matrix */}
                  <div>
                    <h4 className="text-xs font-semibold font-mono text-gray-400 uppercase tracking-wider mb-2">
                      Failsafe Risk Matrix (Mitigation Engineering)
                    </h4>
                    <div className="space-y-2.5">
                      {simResult.risks.map((r: any, idx: number) => (
                        <div key={idx} className="bg-gray-950 border border-gray-900 rounded-lg p-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="flex gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-bold text-gray-300">Identified Risk</p>
                              <p className="text-[11px] text-gray-400 mt-0.5">{r.risk}</p>
                            </div>
                          </div>
                          <div className="border-t md:border-t-0 md:border-l border-gray-900 pt-2.5 md:pt-0 md:pl-3 flex gap-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-bold text-gray-300">Active Mitigation Plan</p>
                              <p className="text-[11px] text-gray-400 mt-0.5">{r.mitigation}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ROI metrics & SDG indicators */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-gray-950 border border-gray-900 rounded-lg p-3 text-center">
                      <p className="text-[10px] font-mono text-gray-400 uppercase">Capital/Financial Efficiency</p>
                      <p className="text-2xl font-bold font-mono text-indigo-400 mt-1">{simResult.financialRoi}/100</p>
                    </div>
                    <div className="bg-gray-950 border border-gray-900 rounded-lg p-3 text-center">
                      <p className="text-[10px] font-mono text-gray-400 uppercase">Social Return (Satisfaction)</p>
                      <p className="text-2xl font-bold font-mono text-pink-400 mt-1">{simResult.socialRoi}/100</p>
                    </div>
                    <div className="bg-gray-950 border border-gray-900 rounded-lg p-3 text-center flex flex-col justify-center items-center">
                      <p className="text-[10px] font-mono text-gray-400 uppercase mb-1">UN SDGs Aligned</p>
                      <div className="flex flex-wrap justify-center gap-1">
                        {simResult.sdgsAligned.map((sdg: string, idx: number) => (
                          <span key={idx} className="text-[9px] bg-indigo-950 text-indigo-300 border border-indigo-900/40 px-1.5 py-0.5 rounded" title={sdg}>
                            {sdg.split(" - ")[0]}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions to take */}
                  <div>
                    <h4 className="text-xs font-semibold font-mono text-gray-400 uppercase tracking-wider mb-2">
                      Immediate Actionable Directives
                    </h4>
                    <ul className="space-y-1.5">
                      {simResult.recommendedActions.map((act: string, idx: number) => (
                        <li key={idx} className="text-xs text-gray-300 flex items-start gap-2">
                          <span className="w-5 h-5 rounded-full bg-indigo-950 text-indigo-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Publish proposal notice */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-emerald-950/10 border border-emerald-900/30 rounded-lg">
                    <div>
                      <h4 className="text-xs font-bold text-white">Post to Public Registry & Engage Citizens</h4>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Submit this forecast to let other planners, stakeholders, and residents comment, like, or officially approve the policy.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handlePublishScenario}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-4 rounded shadow-md transition-all duration-200 text-nowrap cursor-pointer"
                    >
                      Post Proposal Registry
                    </button>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* TAB 3: PUBLIC REGISTRY & COMMENTS BOARD */}
          {activeTab === "registry" && (
            <div className="space-y-4">
              <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 shadow-xl">
                <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                  <BookmarkCheck className="w-5 h-5 text-indigo-400" />
                  Civic Registry of Simulated Proposals
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  A transparent ledger of community development scenarios, municipal plans, and crowd-sourced citizen ideas. Review predictive forecasting indexes, upvote, and voice your opinion.
                </p>
              </div>

              {scenarios.length === 0 ? (
                <div className="bg-[#111827] border border-gray-800 rounded-xl p-8 text-center">
                  <HelpCircle className="w-10 h-10 text-gray-700 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-gray-300">No Registry Proposals Found</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Head over to the <strong className="text-indigo-400 cursor-pointer" onClick={() => setActiveTab("simulator")}>Scenario Builder</strong> to simulate and submit the first proposal.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {scenarios.map((s) => {
                    const isExpanded = expandedScenarioId === s.id;
                    const targetDistrictObj = districts.find(d => d.id === s.district);
                    const isApproved = s.status === "Approved";

                    return (
                      <div 
                        key={s.id}
                        className={`bg-[#111827] border rounded-xl overflow-hidden shadow-xl transition-all duration-300 ${
                          isExpanded ? "border-indigo-500/80 ring-1 ring-indigo-500/10" : "border-gray-800 hover:border-gray-700"
                        }`}
                      >
                        {/* Header accordion trigger */}
                        <div 
                          className="p-5 flex flex-col sm:flex-row items-start justify-between gap-4 cursor-pointer select-none"
                          onClick={() => setExpandedScenarioId(isExpanded ? null : s.id)}
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {isApproved ? (
                                <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase tracking-wider">
                                  Approved & Implemented
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-indigo-500/10 text-indigo-400 uppercase tracking-wide">
                                  Pending Review
                                </span>
                              )}
                              <span className="text-[10px] font-mono text-gray-500">
                                {targetDistrictObj ? targetDistrictObj.name : "City-wide"}
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-white hover:text-indigo-400 transition-colors">
                              {s.title}
                            </h3>
                            <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">
                              {s.description}
                            </p>
                          </div>

                          {/* Quick interactions & action buttons */}
                          <div className="flex items-center gap-3 self-end sm:self-center">
                            <button
                              onClick={(e) => handleLikeScenario(s.id, e)}
                              className="px-2.5 py-1.5 rounded-lg bg-gray-950 border border-gray-800 text-gray-400 hover:text-rose-400 transition-colors duration-200 flex items-center gap-1.5 text-xs font-mono"
                              title="Upvote / Support this design"
                            >
                              <Heart className="w-3.5 h-3.5 text-rose-500" />
                              <span>{s.likes}</span>
                            </button>

                            {s.result && !isApproved && (
                              <button
                                onClick={(e) => handleApproveScenario(s, e)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                                title="Enact policy. Positive indices will merge into the City Indicators!"
                              >
                                Approve & Enact
                              </button>
                            )}

                            <div>
                              {isExpanded ? (
                                <ChevronDown className="w-5 h-5 text-gray-400" />
                              ) : (
                                <ChevronRight className="w-5 h-5 text-gray-400" />
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Collapsed/Expanded Simulation Body Panel */}
                        {isExpanded && s.result && (
                          <div className="px-5 pb-5 border-t border-gray-900 bg-gray-950 bg-opacity-30 pt-5 space-y-6">
                            
                            {/* Forecast Grid */}
                            <div>
                              <h4 className="text-[11px] font-bold font-mono text-gray-400 uppercase tracking-wider mb-2.5">
                                AI Predicted Index Modifications
                              </h4>
                              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                {Object.entries(s.result.predictedMetrics).map(([key, val]: [string, any]) => {
                                  const label = {
                                    sustainability: "Eco / Climate",
                                    mobility: "Mobility",
                                    safety: "Public Safety",
                                    wellness: "Wellness",
                                    economicGrowth: "Economy"
                                  }[key] || key;
                                  return (
                                    <div key={key} className="bg-gray-950 border border-gray-900 rounded p-2 text-center">
                                      <p className="text-[9px] font-mono text-gray-500 uppercase">{label}</p>
                                      <p className={`text-base font-bold font-mono mt-0.5 ${val >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                                        {val >= 0 ? "+" : ""}{val}%
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Aligned SDGs */}
                            <div>
                              <div className="flex flex-wrap gap-1">
                                {s.result.sdgsAligned.map((sdg, idx) => (
                                  <span key={idx} className="text-[10px] bg-indigo-950/60 border border-indigo-900/30 text-indigo-300 px-2.5 py-0.5 rounded-full font-mono">
                                    {sdg}
                                  </span>
                                ))}
                              </div>
                            </div>

                            {/* Comment and civic opinion section */}
                            <div className="border-t border-gray-900 pt-5 space-y-4">
                              <h4 className="text-xs font-bold font-mono text-gray-300 uppercase tracking-wide flex items-center gap-1.5">
                                <MessageSquare className="w-4 h-4 text-indigo-400" />
                                Community Feedback Forum ({s.comments.length} comments)
                              </h4>

                              {s.comments.length === 0 ? (
                                <p className="text-xs text-gray-500 italic">
                                  No community commentary posted yet. Be the first planner or resident to write a response!
                                </p>
                              ) : (
                                <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-2">
                                  {s.comments.map((c) => {
                                    const roleColors = {
                                      "Citizen": "text-emerald-400 bg-emerald-500/5 border-emerald-500/10",
                                      "Planner": "text-indigo-400 bg-indigo-500/5 border-indigo-500/10",
                                      "Council Member": "text-pink-400 bg-pink-500/5 border-pink-500/10",
                                      "Stakeholder": "text-amber-400 bg-amber-500/5 border-amber-500/10",
                                    }[c.role] || "text-gray-400 bg-gray-500/5";

                                    return (
                                      <div key={c.id} className="bg-gray-950 border border-gray-900 rounded-lg p-3 text-xs leading-relaxed space-y-1">
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center gap-2">
                                            <span className="font-bold text-gray-200">{c.author}</span>
                                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono border ${roleColors}`}>
                                              {c.role}
                                            </span>
                                          </div>
                                          {c.sentiment === "positive" && <span className="text-[10px] font-mono text-emerald-400">Positive sentiment</span>}
                                          {c.sentiment === "negative" && <span className="text-[10px] font-mono text-rose-400">Negative concern</span>}
                                        </div>
                                        <p className="text-gray-400">{c.text}</p>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Form to post feedback opinion */}
                              <form onSubmit={(e) => handleAddComment(s.id, e)} className="space-y-3 pt-2">
                                <div className="flex flex-col sm:flex-row gap-2.5">
                                  <div className="flex-1">
                                    <input 
                                      type="text"
                                      value={commentText}
                                      onChange={(e) => setCommentText(e.target.value)}
                                      placeholder="Voice your opinion or point out potential issues..."
                                      className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                                      required
                                    />
                                  </div>
                                  <div className="flex gap-2">
                                    <select
                                      value={commentRole}
                                      onChange={(e) => setCommentRole(e.target.value as any)}
                                      className="bg-gray-950 border border-gray-800 rounded-lg px-2 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-indigo-500 font-mono"
                                    >
                                      <option value="Citizen">Citizen Persona</option>
                                      <option value="Planner">Planner Persona</option>
                                      <option value="Council Member">Council Representative</option>
                                      <option value="Stakeholder">Stakeholder Advocate</option>
                                    </select>
                                    <button
                                      type="submit"
                                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-1.5 rounded-lg shadow-md transition-colors"
                                    >
                                      Post Comment
                                    </button>
                                  </div>
                                </div>
                              </form>

                            </div>

                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </section>

        {/* 5. RIGHT SECTOR: AI POLICY DECISION COMPANION (4 COLS ON DESKTOP) */}
        <section className="lg:col-span-4 flex flex-col h-[650px] bg-[#111827] border border-gray-800 rounded-xl overflow-hidden shadow-xl">
          
          {/* Assistant Header */}
          <div className="bg-[#0d1322] border-b border-gray-900 p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping" />
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  CivicIntelligence AI Advisor
                </h3>
                <p className="text-[10px] font-mono text-gray-400">Conversational Policy Analyst</p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-indigo-500/15 text-indigo-400 font-bold">
              3.5 Flash
            </span>
          </div>

          {/* Assistant Chat Bubbles Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin scrollbar-thumb-gray-800">
            {chatMessages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div 
                  key={msg.id} 
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[10px] text-gray-500 font-mono">{msg.timestamp}</span>
                    <span className="text-[9px] font-mono uppercase font-semibold text-gray-400">
                      {isUser ? "You" : "Advisor"}
                    </span>
                  </div>

                  <div className={`p-3 rounded-xl text-xs leading-relaxed max-w-[85%] font-sans ${
                    isUser 
                      ? "bg-indigo-600 text-white rounded-tr-none shadow-md" 
                      : "bg-gray-950 border border-gray-900 text-gray-300 rounded-tl-none leading-relaxed"
                  }`}>
                    {/* Preserve format and spacing */}
                    <div className="whitespace-pre-wrap break-words">
                      {msg.content}
                    </div>
                  </div>
                </div>
              );
            })}

            {isChatLoading && (
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-[9px] font-mono uppercase font-semibold text-gray-500">Advisor</span>
                </div>
                <div className="bg-gray-950 border border-gray-900 rounded-xl rounded-tl-none p-3 text-xs text-gray-400 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                  <span>Generating municipal intelligence...</span>
                </div>
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>

          {/* Quick-Suggest Help Prompts */}
          <div className="px-4 py-2 bg-gray-950/60 border-t border-gray-900">
            <p className="text-[10px] font-mono text-gray-500 uppercase mb-1 flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" /> Recommended Queries
            </p>
            <div className="flex flex-wrap gap-1.5">
              {samplePrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendChatMessage(p)}
                  className="text-[10px] bg-gray-950 hover:bg-gray-900 border border-gray-800 hover:border-gray-700 text-gray-400 hover:text-white px-2 py-1 rounded transition-colors text-left"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Form Input */}
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSendChatMessage(); }} 
            className="p-3 bg-[#0d1322] border-t border-gray-900 flex gap-2"
          >
            <input 
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask for advice on zoning, emissions, transport..."
              className="flex-1 bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
              disabled={isChatLoading}
            />
            <button
              type="submit"
              disabled={isChatLoading || !chatInput.trim()}
              className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 text-white font-medium transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </section>

      </main>

    </div>
  );
}
