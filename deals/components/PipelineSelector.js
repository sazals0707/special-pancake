"use client";

import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";

export default function PipelineSelector({
  pipelines,
  selectedPipeline,
  onSelectPipeline,
  onManagePipelines,
  isLoading,
}) {
  if (isLoading) {
    return (
      <div className="flex items-center space-x-3">
        <div className="h-9 w-24 bg-gray-200 animate-pulse rounded-md"></div>
        <div className="h-9 w-24 bg-gray-200 animate-pulse rounded-md"></div>
        <div className="h-9 w-6 bg-gray-200 animate-pulse rounded-md"></div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between w-full bg-white border-b border-gray-100">
      {/* Pipeline Tabs */}
      <div className="flex items-center">
        {pipelines.map((pipeline) => {
          const isSelected = selectedPipeline?.id === pipeline.id;
          return (
            <button
              key={pipeline.id}
              onClick={() => onSelectPipeline(pipeline)}
              className={`px-3 py-3 text-sm font-medium transition-all duration-200 relative
                ${
                  isSelected
                    ? "text-secondary border-b-4 border-secondary"
                    : "text-gray-600 hover:text-gray-900 border-b-3 border-transparent hover:border-gray-200"
                }
              `}
            >
              {pipeline.name}
            </button>
          );
        })}
      </div>

      {/* Manage Pipelines Button - Right Side */}
      <Button
        size="sm"
        variant="ghost"
        onClick={onManagePipelines}
        className="h-8 px-3 text-xs text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-md"
      >
        <Settings className="h-3 w-3 mr-1" />
        Manage Pipelines
      </Button>
    </div>
  );
}
