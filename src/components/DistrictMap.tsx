import React, { useState } from "react";
import { District } from "../types";
import { Map, AlertTriangle, Briefcase, Users, DollarSign, Activity } from "lucide-react";

interface DistrictMapProps {
  districts: District[];
  selectedDistrict: District | null;
  onSelectDistrict: (district: District) => void;
}

export default function DistrictMap({ districts, selectedDistrict, onSelectDistrict }: DistrictMapProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Simple relative positions for SVG shapes
  const getDistrictPath = (id: string) => {
    switch (id) {
      case "north-industrial":
        return "M 20,20 L 260,20 L 200,160 L 20,160 Z"; // Top left
      case "downtown":
        return "M 20,170 L 200,170 L 220,310 L 20,310 Z"; // Center left
      case "west-innovation":
        return "M 20,320 L 220,320 L 180,480 L 20,480 Z"; // Bottom left
      case "east-residential":
        return "M 270,20 L 580,20 L 580,250 L 210,250 L 270,20 Z"; // Top right / Center right
      case "south-parks":
        return "M 230,260 L 580,260 L 580,480 L 190,480 L 230,260 Z"; // Bottom right
      default:
        return "";
    }
  };

  const getDistrictColor = (district: District, isHovered: boolean, isSelected: boolean) => {
    if (isSelected) return "fill-indigo-600 stroke-white stroke-[2.5px]";
    if (isHovered) return "fill-indigo-950/80 stroke-indigo-400 stroke-[2px] cursor-pointer";

    // Standard styling based on key indicator (e.g. green for eco, orange for industrial)
    switch (district.id) {
      case "north-industrial":
        return "fill-gray-900 stroke-gray-700 hover:fill-gray-800";
      case "downtown":
        return "fill-rose-950/40 stroke-rose-900/60 hover:fill-rose-950/60";
      case "west-innovation":
        return "fill-blue-950/40 stroke-blue-900/60 hover:fill-blue-950/60";
      case "east-residential":
        return "fill-cyan-950/30 stroke-cyan-900/50 hover:fill-cyan-950/50";
      case "south-parks":
        return "fill-emerald-950/40 stroke-emerald-900/60 hover:fill-emerald-950/60";
      default:
        return "fill-gray-800 stroke-gray-700";
    }
  };

  return (
    <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* 1. Map Canvas Section */}
      <div className="lg:col-span-7 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 rounded bg-indigo-500/10 text-indigo-400">
              <Map className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-white font-sans tracking-tight">
              Community Spatial Analytics Map
            </h2>
          </div>
          <p className="text-xs text-gray-400">
            Interactive visual grid. Hover or click on a district zone to overlay local sensors, population density, active civic works, and alerts.
          </p>
        </div>

        {/* SVG Interactive Canvas */}
        <div className="relative border border-gray-950 rounded-lg p-2 bg-[#090d16] mt-4 aspect-[600/500] w-full flex items-center justify-center overflow-hidden">
          {/* Subtle grid pattern background */}
          <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none" />

          <svg 
            viewBox="0 0 600 500" 
            className="w-full h-full max-h-[420px]"
            style={{ filter: "drop-shadow(0 4px 6px rgba(0, 0, 0, 0.4))" }}
          >
            {districts.map((d) => {
              const path = getDistrictPath(d.id);
              const isSelected = selectedDistrict?.id === d.id;
              const isHovered = hoveredId === d.id;
              
              // Custom text coordinates for labelling
              const labelCoords = {
                "north-industrial": { x: 110, y: 80 },
                "downtown": { x: 100, y: 230 },
                "west-innovation": { x: 100, y: 390 },
                "east-residential": { x: 420, y: 130 },
                "south-parks": { x: 390, y: 370 },
              }[d.id] || { x: 300, y: 250 };

              return (
                <g key={d.id}>
                  <path
                    d={path}
                    className={`transition-all duration-300 ${getDistrictColor(d, isHovered, isSelected)}`}
                    onClick={() => onSelectDistrict(d)}
                    onMouseEnter={() => setHoveredId(d.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  />
                  {/* District Text Label */}
                  <text
                    x={labelCoords.x}
                    y={labelCoords.y}
                    className={`pointer-events-none text-[11px] font-mono font-medium tracking-wide uppercase select-none transition-colors duration-200 ${
                      isSelected ? "fill-white font-bold" : "fill-gray-400"
                    }`}
                    textAnchor="middle"
                  >
                    {d.id.split("-")[0]}
                  </text>
                  {/* Subtle active anomaly marker */}
                  {d.anomalies && d.anomalies.length > 0 && (
                    <circle
                      cx={labelCoords.x}
                      cy={labelCoords.y + 15}
                      r="4"
                      className="fill-rose-500 animate-ping"
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {/* Simple Legend overlay */}
          <div className="absolute bottom-3 left-3 bg-gray-950/90 border border-gray-800 rounded px-2.5 py-1.5 text-[10px] font-mono text-gray-400 flex gap-4 backdrop-blur-sm shadow-md">
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-900 border border-rose-500/40" />
              <span>Commercial</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-cyan-950 border border-cyan-500/30" />
              <span>Residential</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-950 border border-emerald-500/40" />
              <span>Eco Zone</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. District Inspector/Overlay Panel */}
      <div className="lg:col-span-5 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-gray-800/80 pt-5 lg:pt-0 lg:pl-6">
        {selectedDistrict ? (
          <div className="h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/10 text-indigo-400 uppercase tracking-wide">
                  Active Inspector
                </span>
                <span className="text-xs font-mono text-gray-500 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-indigo-500" /> Live Sensor Feed
                </span>
              </div>

              <h3 className="text-xl font-bold text-white tracking-tight mt-3">
                {selectedDistrict.name}
              </h3>
              <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                {selectedDistrict.description}
              </p>

              {/* Demographics / Quick stats */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="bg-gray-950/80 border border-gray-900 rounded p-2 flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                  <div>
                    <p className="text-[10px] font-mono text-gray-500 uppercase">Population</p>
                    <p className="text-xs font-semibold text-gray-200">{selectedDistrict.population}</p>
                  </div>
                </div>
                <div className="bg-gray-950/80 border border-gray-900 rounded p-2 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                  <div>
                    <p className="text-[10px] font-mono text-gray-500 uppercase">Zoning Spend</p>
                    <p className="text-xs font-semibold text-gray-200">{selectedDistrict.budgetSpent}</p>
                  </div>
                </div>
              </div>

              {/* Selected District Metrics Grid */}
              <div className="mt-5">
                <h4 className="text-xs font-semibold font-mono text-gray-400 uppercase tracking-wider mb-2">
                  Local Sustainability Indicators
                </h4>
                <div className="space-y-2.5">
                  {Object.entries({
                    "Eco-Carbon": selectedDistrict.sustainability,
                    "Commute Flow": selectedDistrict.mobility,
                    "Safety Index": selectedDistrict.safety,
                    "Public Wellness": selectedDistrict.wellness,
                    "Commercial Growth": selectedDistrict.economicGrowth,
                  }).map(([key, value]) => (
                    <div key={key}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-400 font-mono">{key}</span>
                        <span className="text-white font-mono font-medium">{value}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-950 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-indigo-500 transition-all duration-500"
                          style={{ width: `${value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Anomalies and sensor warnings */}
              {selectedDistrict.anomalies && selectedDistrict.anomalies.length > 0 ? (
                <div className="mt-5 bg-rose-500/5 border border-rose-950 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 text-rose-400 text-xs font-semibold uppercase font-mono mb-1.5">
                    <AlertTriangle className="w-4 h-4 animate-bounce" /> Sensor Anomaly Detected
                  </div>
                  <ul className="space-y-1">
                    {selectedDistrict.anomalies.map((a, idx) => (
                      <li key={idx} className="text-[11px] text-gray-300 leading-snug flex items-start gap-1">
                        <span className="text-rose-500 font-bold">•</span>
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="mt-5 bg-emerald-500/5 border border-emerald-950 rounded-lg p-3 text-[11px] text-emerald-400 font-mono flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  All ecological & safety telemetry within safe bounds.
                </div>
              )}
            </div>

            {/* Active Programs & Initiatives list */}
            <div className="mt-5 pt-4 border-t border-gray-900">
              <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-semibold uppercase font-mono mb-2">
                <Briefcase className="w-3.5 h-3.5" /> Approved Programs
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedDistrict.activePrograms.map((p, idx) => (
                  <span key={idx} className="text-[10px] bg-gray-950 border border-gray-800 text-gray-300 px-2 py-1 rounded">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col justify-center items-center text-center py-10">
            <Map className="w-10 h-10 text-gray-700 animate-pulse mb-3" />
            <p className="text-sm font-semibold text-gray-300">No District Selected</p>
            <p className="text-xs text-gray-500 mt-1 max-w-[220px]">
              Click on any sector of the city map to drill down into active zoning, anomalies, and live indicators.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
