import React from "react";
import { CommunityMetric } from "../types";
import { TrendingUp, TrendingDown, Minus, Info } from "lucide-react";

interface MetricCardProps {
  key?: string;
  metric: CommunityMetric;
  onSelectInfo?: () => void;
}

export default function MetricCard({ metric, onSelectInfo }: MetricCardProps) {
  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "up":
        return <TrendingUp className="w-4 h-4 text-emerald-400" />;
      case "down":
        return <TrendingDown className="w-4 h-4 text-rose-400" />;
      default:
        return <Minus className="w-4 h-4 text-gray-400" />;
    }
  };

  const getTrendText = (trend: string) => {
    switch (trend) {
      case "up":
        return "Improving";
      case "down":
        return "Decline Risk";
      default:
        return "Stable";
    }
  };

  return (
    <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 relative overflow-hidden transition-all duration-300 hover:border-gray-700 shadow-xl flex flex-col justify-between">
      {/* Decorative Top Accent Line */}
      <div className={`absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r ${metric.color}`} />

      <div>
        <div className="flex items-start justify-between">
          <p className="text-xs font-mono text-gray-400 uppercase tracking-wider">{metric.unit}</p>
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-900 border border-gray-800 text-gray-300">
            {getTrendIcon(metric.trend)}
            <span>{getTrendText(metric.trend)}</span>
          </div>
        </div>

        <h3 className="text-lg font-medium text-white tracking-tight mt-3">{metric.name}</h3>
        <p className="text-xs text-gray-400 mt-1 line-clamp-2">{metric.description}</p>
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-4xl font-extrabold text-white tracking-tight font-mono">{metric.value}%</span>
          <button 
            onClick={onSelectInfo}
            className="text-gray-500 hover:text-white transition-colors duration-200"
            title="View Details"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Progress Bar with gradient */}
        <div className="w-full h-2.5 bg-gray-950 rounded-full overflow-hidden border border-gray-900">
          <div 
            className={`h-full bg-gradient-to-r ${metric.color} rounded-full transition-all duration-1000`}
            style={{ width: `${metric.value}%` }}
          />
        </div>
      </div>
    </div>
  );
}
