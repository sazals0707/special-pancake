"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import AddDealModal from "./AddDealModal";
import PersonDetailSheet from "@/components/dashboard/PersonDetailSheet";
import { getRelativeTime } from "@/lib/dateUtils";

export default function DealsTable({
  pipeline,
  deals,
  onDealMove,
  onDealUpdate,
  onDealDelete,
  onAddDeal,
  people,
}) {
  const [selectedPersonId, setSelectedPersonId] = useState(null);
  const [isPersonDetailOpen, setIsPersonDetailOpen] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedStage, setSelectedStage] = useState(null);

  if (!pipeline || !pipeline.pipeline_stages) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">No pipeline selected</p>
      </div>
    );
  }

  if (pipeline.pipeline_stages.length === 0) {
    return (
      <div className="text-center py-8">
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          No Stages in Pipeline
        </h3>
        <p className="text-gray-600">
          This pipeline doesn't have any stages yet.
        </p>
      </div>
    );
  }

  // Group deals by stage
  const dealsByStage = {};
  pipeline.pipeline_stages.forEach((stage) => {
    dealsByStage[stage.id] = deals.filter(
      (deal) => deal.pipeline_stage === stage.id
    );
  });

  // Get all people IDs for navigation
  const allPeopleIds = deals
    .filter((deal) => deal.people)
    .map((deal) => deal.people)
    .filter((id, index, arr) => arr.indexOf(id) === index);

  const handlePersonClick = (personId) => {
    setSelectedPersonId(personId);
    setIsPersonDetailOpen(true);
  };

  const handlePersonUpdated = (newPersonId) => {
    if (newPersonId) {
      setSelectedPersonId(newPersonId);
    } else {
      setIsPersonDetailOpen(false);
      setSelectedPersonId(null);
    }
  };

  const handleStageChange = (dealId, newStageId) => {
    const deal = deals.find((d) => d.id === dealId);
    if (deal) {
      onDealMove(dealId, deal.pipeline_stage, newStageId);
    }
  };

  const handleAddDeal = (stageId) => {
    setSelectedStage(stageId);
    setShowAddModal(true);
  };

  return (
    <>
      <div className="w-full">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-medium text-gray-900">
            {pipeline.name} Deals
          </h2>
        </div>

        {/* Clean Google Sheets-style Table */}
        <div className="bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-full table-fixed">
              <thead>
                <tr>
                  {pipeline.pipeline_stages.map((stage) => (
                    <th
                      key={stage.id}
                      className="px-2 py-3 text-left text-xs font-medium text-gray-600 w-1/4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="truncate">
                          {stage.name} ({dealsByStage[stage.id]?.length || 0})
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleAddDeal(stage.id)}
                          className="h-4 w-4 p-0 hover:bg-gray-100 opacity-60 hover:opacity-100"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Calculate max rows needed */}
                {Array.from({
                  length: Math.max(
                    ...pipeline.pipeline_stages.map(
                      (stage) => dealsByStage[stage.id]?.length || 0
                    ),
                    1
                  ),
                }).map((_, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-gray-50/30">
                    {pipeline.pipeline_stages.map((stage) => {
                      const deal = dealsByStage[stage.id]?.[rowIndex];
                      return (
                        <td
                          key={`${stage.id}-${rowIndex}`}
                          className="px-2 py-1.5 text-sm align-top"
                        >
                          {deal ? (
                            <div className="flex items-center justify-between group">
                              <button
                                onClick={() => handlePersonClick(deal.people)}
                                className="text-left hover:text-blue-600 transition-colors flex-1 min-w-0"
                                title={`Created: ${new Date(
                                  deal.created_at
                                ).toLocaleString()}`}
                              >
                                <div className="font-medium text-gray-900 truncate text-sm">
                                  {deal.people_name || "Unknown Person"}
                                </div>
                                <div className="text-[10px] text-gray-400 mt-0.5">
                                  {getRelativeTime(deal.created_at)}
                                </div>
                              </button>
                              <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <select
                                  value={deal.pipeline_stage}
                                  onChange={(e) =>
                                    handleStageChange(deal.id, e.target.value)
                                  }
                                  className="text-xs border-0 bg-transparent focus:ring-0 focus:border-0 text-gray-400 hover:text-gray-600 cursor-pointer"
                                >
                                  {pipeline.pipeline_stages.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.name}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  onClick={() => onDealDelete(deal.id)}
                                  className="text-gray-400 hover:text-red-500 transition-colors"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="h-8"></div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Deal Modal */}
      {showAddModal && (
        <AddDealModal
          isOpen={showAddModal}
          onClose={() => {
            setShowAddModal(false);
            setSelectedStage(null);
          }}
          onSubmit={onAddDeal}
          pipelineStageId={selectedStage}
          people={people}
        />
      )}

      {/* Person Detail Sheet */}
      {selectedPersonId && (
        <PersonDetailSheet
          personId={selectedPersonId}
          isOpen={isPersonDetailOpen}
          onClose={() => {
            setIsPersonDetailOpen(false);
            setSelectedPersonId(null);
          }}
          onPersonUpdated={handlePersonUpdated}
          allPeopleIds={allPeopleIds}
        />
      )}
    </>
  );
}
