"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Check, X } from "lucide-react";
import PersonDetailSheet from "@/components/dashboard/PersonDetailSheet";
import { usePipelineStages } from "@/hooks/useDeals";
import DraggableStageColumn from "./DraggableStageColumn";

function CreateStageColumn({ pipeline }) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newStageName, setNewStageName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const { createPipelineStage } = usePipelineStages();

  const handleCreateStage = async () => {
    if (newStageName.trim() && !isCreating) {
      setIsCreating(true);
      try {
        // Get the highest order from existing stages
        const maxOrder = Math.max(
          ...pipeline.pipeline_stages.map((stage) => stage.order),
          -1
        );
        const newOrder = maxOrder + 1;

        await createPipelineStage({
          pipeline: pipeline.id,
          name: newStageName.trim(),
          order: newOrder,
        });

        setNewStageName("");
        setShowCreateForm(false);
      } catch (error) {
        console.error("Error creating stage:", error);
        alert("Error creating stage. Please try again.");
      } finally {
        setIsCreating(false);
      }
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleCreateStage();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowCreateForm(false);
      setNewStageName("");
    }
  };

  return (
    <div
      className="w-64 flex flex-col bg-gray-25"
      style={{
        height: "calc(100vh - 200px)", // Set to viewport height minus header space
        minHeight: "600px", // Fallback minimum height
      }}
    >
      {/* Header */}
      <div className="p-3 pb-2 border-b border-gray-100">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center space-x-2 flex-1 min-w-0">
            {showCreateForm ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleCreateStage();
                }}
                className="flex items-center space-x-2 flex-1"
              >
                <Input
                  type="text"
                  value={newStageName}
                  onChange={(e) => setNewStageName(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Stage name..."
                  className="h-8 text-sm border-gray-200 focus:border-gray-400 focus:ring-1 focus:ring-gray-400/20 rounded"
                  disabled={isCreating}
                  autoFocus
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="ghost"
                  disabled={isCreating || !newStageName.trim()}
                  className="h-8 w-8 p-0 hover:bg-gray-100 hover:text-gray-700 rounded transition-colors"
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setShowCreateForm(false);
                    setNewStageName("");
                  }}
                  disabled={isCreating}
                  className="h-8 w-8 p-0 hover:bg-gray-100 hover:text-gray-700 rounded transition-colors"
                >
                  <X className="h-4 w-4" />
                </Button>
              </form>
            ) : (
              <button
                onClick={() => setShowCreateForm(true)}
                className="flex items-center space-x-2 flex-1 min-w-0 text-left hover:bg-gray-100 px-2 py-1 rounded transition-colors group"
              >
                <Plus className="h-4 w-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                <h3 className="text-sm font-semibold text-gray-500 truncate group-hover:text-gray-700">
                  Add New Stage
                </h3>
              </button>
            )}
          </div>
        </div>

        {/* Placeholder for consistency */}
        <div className="mb-0 opacity-0">
          <div className="w-full flex items-center justify-start p-2 m-0">
            <div className="flex items-center justify-start space-x-2">
              <Plus className="h-5 w-5" />
              <span className="text-xs font-medium">Add People</span>
            </div>
          </div>
        </div>
      </div>

      {/* Content area for consistency */}
      <div className="flex-1 p-3 pt-2">{/* Empty content area */}</div>
    </div>
  );
}

export default function KanbanBoard({
  pipeline,
  deals,
  onDealMove,
  onDealUpdate,
  onDealDelete,
  onAddDeal,
  people,
  onPersonClick,
  onPeopleRefetch,
}) {
  const [selectedPersonId, setSelectedPersonId] = useState(null);
  const [selectedPersonStage, setSelectedPersonStage] = useState(null);
  const [isPersonDetailOpen, setIsPersonDetailOpen] = useState(false);
  const [localDeals, setLocalDeals] = useState(deals);
  const [localStages, setLocalStages] = useState(
    pipeline?.pipeline_stages || []
  );
  const columnRefs = useRef({});
  const { reorderPipelineStages } = usePipelineStages();

  // Update local deals when props change
  useEffect(() => {
    setLocalDeals(deals);
  }, [deals]);

  // Update local stages when pipeline changes
  useEffect(() => {
    setLocalStages(pipeline?.pipeline_stages || []);
  }, [pipeline]);

  // Optimistic UI update for drag and drop
  const handleOptimisticDealMove = useCallback(
    (dealId, fromStageId, toStageId) => {
      // Immediately update the local state for instant UI feedback
      setLocalDeals((prevDeals) =>
        prevDeals.map((deal) =>
          deal.id === dealId ? { ...deal, pipeline_stage: toStageId } : deal
        )
      );

      // Then perform the actual backend operation
      onDealMove(dealId, fromStageId, toStageId);
    },
    [onDealMove]
  );

  // Handle stage reordering
  const handleStageReorder = useCallback(
    async (dragIndex, hoverIndex) => {
      if (dragIndex === hoverIndex) return;

      const draggedStage = localStages[dragIndex];

      // Optimistically update the local state
      const newStages = [...localStages];
      const [draggedItem] = newStages.splice(dragIndex, 1);
      newStages.splice(hoverIndex, 0, draggedItem);

      // Update orders to match new positions
      const updatedStages = newStages.map((stage, index) => ({
        ...stage,
        order: index,
      }));

      setLocalStages(updatedStages);

      try {
        // Call the backend to reorder the stage
        await reorderPipelineStages(pipeline.id, draggedStage.id, hoverIndex);
      } catch (error) {
        console.error("Error reordering stage:", error);
        // Revert optimistic update on error
        setLocalStages(pipeline?.pipeline_stages || []);
      }
    },
    [localStages, pipeline, reorderPipelineStages]
  );

  // Callback ref to track column heights
  const setColumnRef = useCallback((stageId, ref) => {
    if (ref) {
      columnRefs.current[stageId] = ref;
    } else {
      delete columnRefs.current[stageId];
    }
  }, []);

  if (!pipeline || !pipeline.pipeline_stages) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">No pipeline selected</p>
      </div>
    );
  }

  // Check if pipeline has stages
  if (pipeline.pipeline_stages.length === 0) {
    return (
      <div className="w-full overflow-x-auto scrollbar-hide pb-4">
        <div className="flex space-x-6" style={{ minWidth: "fit-content" }}>
          {/* Create New Stage Column - Show when no stages exist */}
          <CreateStageColumn
            key={`create-stage-${pipeline.id}`}
            pipeline={pipeline}
          />
        </div>
      </div>
    );
  }

  // Group deals by stage (use local deals for optimistic updates)
  const dealsByStage = {};
  localStages.forEach((stage) => {
    dealsByStage[stage.id] = localDeals.filter(
      (deal) => deal.pipeline_stage === stage.id
    );
  });

  // Get people IDs from the same stage for navigation
  const getPeopleIdsForStage = (stageId) => {
    return localDeals
      .filter((deal) => deal.people && deal.pipeline_stage === stageId)
      .map((deal) => deal.people)
      .filter((id, index, arr) => arr.indexOf(id) === index); // Remove duplicates
  };

  const handlePersonClick = (personId, stageId) => {
    setSelectedPersonId(personId);
    setSelectedPersonStage(stageId);
    setIsPersonDetailOpen(true);
  };

  const handlePersonUpdated = (newPersonId) => {
    if (newPersonId) {
      setSelectedPersonId(newPersonId);
      // Keep the same stage when navigating to a new person
    } else {
      setIsPersonDetailOpen(false);
      setSelectedPersonId(null);
      setSelectedPersonStage(null);
      // Refetch people data when person detail is closed
      if (onPeopleRefetch) {
        onPeopleRefetch();
      }
    }
  };

  return (
    <>
      {/* Kanban Board with hidden scrollbar */}
      <div className="w-full overflow-x-auto scrollbar-hide pb-4 flex-1">
        <div className="flex h-full" style={{ minWidth: "fit-content" }}>
          {localStages.map((stage, index) => (
            <div
              key={`stage-${stage.id}-${stage.name}-${stage.order}`}
              className="flex items-stretch"
            >
              {/* Stage Column */}
              <DraggableStageColumn
                stage={stage}
                index={index}
                deals={dealsByStage[stage.id] || []}
                onDealMove={handleOptimisticDealMove}
                onDealUpdate={onDealUpdate}
                onDealDelete={onDealDelete}
                onAddDeal={onAddDeal}
                people={people}
                onPersonClick={(personId) =>
                  handlePersonClick(personId, stage.id)
                }
                onStageReorder={handleStageReorder}
                totalStages={localStages.length}
                setColumnRef={setColumnRef}
              />

              {/* Divider - only show between stages, not after the last one */}
              {index < localStages.length - 1 && (
                <div className="flex items-stretch px-2">
                  <div className="w-px h-full bg-gray-200"></div>
                </div>
              )}
            </div>
          ))}

          {/* Divider before Create Stage Column */}
          {localStages.length > 0 && (
            <div className="flex items-stretch px-2">
              <div className="w-px h-full bg-gray-200"></div>
            </div>
          )}

          {/* Create New Stage Column - Always at the end */}
          <CreateStageColumn
            key={`create-stage-stage-${pipeline.id}`}
            pipeline={pipeline}
          />
        </div>
      </div>

      {/* Person Detail Sheet */}
      {selectedPersonId && selectedPersonStage && (
        <PersonDetailSheet
          personId={selectedPersonId}
          isOpen={isPersonDetailOpen}
          onClose={() => {
            setIsPersonDetailOpen(false);
            setSelectedPersonId(null);
            setSelectedPersonStage(null);
            // Refetch people data when person detail is closed
            if (onPeopleRefetch) {
              onPeopleRefetch();
            }
          }}
          onPersonUpdated={handlePersonUpdated}
          allPeopleIds={getPeopleIdsForStage(selectedPersonStage)}
        />
      )}
    </>
  );
}
