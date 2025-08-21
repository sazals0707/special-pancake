"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { usePipelines, useStages, usePipelineStages } from "@/hooks/useDeals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Plus,
  Trash2,
  GripVertical,
  Edit,
  Check,
  X,
  Settings,
  Palette,
} from "lucide-react";
import { useDrag, useDrop } from "react-dnd";
import { toast } from "sonner";

// Optimistic Stage Row Component
function StageRow({
  stage,
  index,
  moveStage,
  onEdit,
  onDelete,
  isReady,
  isOptimistic = false,
}) {
  const ref = useRef(null);
  const [dragDropEnabled, setDragDropEnabled] = useState(true);

  const [{ isDragging }, drag] = useDrag({
    type: "stage",
    item: { id: stage.id, index },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    canDrag: isReady && dragDropEnabled && !isOptimistic,
  });

  const [, drop] = useDrop({
    accept: "stage",
    hover(item) {
      if (item.index !== index) {
        moveStage(item.index, index);
        item.index = index;
      }
    },
    canDrop: isReady && dragDropEnabled && !isOptimistic,
  });

  const dragDropRef = (node) => {
    try {
      ref.current = node;
      if (node && isReady && dragDropEnabled) {
        drag(drop(node));
      }
    } catch (error) {
      console.warn("Drag and drop initialization failed:", error);
      setDragDropEnabled(false);
    }
  };

  return (
    <div
      ref={dragDropRef}
      className={`flex items-center justify-between p-3 rounded-lg border mb-3 transition-all duration-200 ${
        isDragging ? "opacity-50 scale-95" : ""
      } ${
        isOptimistic
          ? "bg-blue-50 border-blue-200 animate-pulse"
          : "bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm"
      }`}
      style={{
        cursor:
          isReady && dragDropEnabled && !isOptimistic ? "move" : "default",
      }}
    >
      <div className="flex items-center space-x-3">
        <GripVertical className="h-4 w-4 text-gray-400" />
        <div className="flex items-center space-x-2">
          <div
            className="w-4 h-4 rounded-full border-2 border-white shadow-sm"
            style={{ backgroundColor: stage.color }}
          />
          <span className="font-medium text-gray-900">{stage.name}</span>
        </div>
      </div>

      <div className="flex items-center space-x-1">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onEdit(stage)}
          className="h-8 w-8 p-0 hover:bg-gray-100"
        >
          <Edit className="h-3 w-3" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onDelete(stage)}
          className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}

// Pipeline Card Component
function PipelineCard({
  pipeline,
  isActive,
  onSelect,
  onEdit,
  onDelete,
  stageCount,
}) {
  return (
    <Card
      className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
        isActive
          ? "ring-2 ring-blue-500 bg-blue-50 border-blue-200"
          : "hover:border-gray-300"
      }`}
      onClick={onSelect}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-gray-900 truncate">
              {pipeline.name}
            </h4>
            {pipeline.description && (
              <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                {pipeline.description}
              </p>
            )}
            <div className="flex items-center space-x-2 mt-2">
              <Badge variant="outline" className="text-xs">
                {stageCount} stages
              </Badge>
            </div>
          </div>

          <div className="flex items-center space-x-1 ml-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(pipeline);
              }}
              className="h-8 w-8 p-0 hover:bg-gray-100"
            >
              <Edit className="h-3 w-3" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(pipeline);
              }}
              className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Form Components
function PipelineForm({ form, onSubmit, onCancel, isEditing, isLoading }) {
  return (
    <Card className="mb-6">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center space-x-2">
          <Settings className="h-5 w-5" />
          <span>{isEditing ? "Edit Pipeline" : "Create New Pipeline"}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="pipelineName" className="text-sm font-medium">
              Pipeline Name *
            </Label>
            <Input
              id="pipelineName"
              value={form.name}
              onChange={(e) => form.onChange("name", e.target.value)}
              placeholder="e.g., Sales Pipeline, Lead Generation"
              className="mt-1"
              required
            />
          </div>

          <div>
            <Label
              htmlFor="pipelineDescription"
              className="text-sm font-medium"
            >
              Description
            </Label>
            <Input
              id="pipelineDescription"
              value={form.description}
              onChange={(e) => form.onChange("description", e.target.value)}
              placeholder="Describe your pipeline's purpose"
              className="mt-1"
            />
          </div>

          <div className="flex items-center space-x-3 pt-2">
            <Button
              type="submit"
              disabled={isLoading || !form.name.trim()}
              className="flex items-center space-x-2"
            >
              {isLoading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              <span>{isEditing ? "Update Pipeline" : "Create Pipeline"}</span>
            </Button>

            {isEditing && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isLoading}
                className="flex items-center space-x-2"
              >
                <X className="h-4 w-4" />
                <span>Cancel</span>
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function StageForm({ form, onSubmit, onCancel, isEditing, isLoading }) {
  return (
    <Card className="mb-6">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center space-x-2">
          <Palette className="h-5 w-5" />
          <span>{isEditing ? "Edit Stage" : "Add New Stage"}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="stageName" className="text-sm font-medium">
              Stage Name *
            </Label>
            <Input
              id="stageName"
              value={form.name}
              onChange={(e) => form.onChange("name", e.target.value)}
              placeholder="e.g., Qualified Lead, Proposal Sent"
              className="mt-1"
              required
            />
          </div>

          <div>
            <Label
              htmlFor="stageColor"
              className="text-sm font-medium flex items-center space-x-1"
            >
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: form.color }}
              />
              <span>Color</span>
            </Label>
            <Input
              id="stageColor"
              type="color"
              value={form.color}
              onChange={(e) => form.onChange("color", e.target.value)}
              className="mt-1 h-10 w-full"
            />
          </div>

          <div className="flex items-center space-x-3 pt-2">
            <Button
              type="submit"
              disabled={isLoading || !form.name.trim()}
              className="flex items-center space-x-2"
            >
              {isLoading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              <span>{isEditing ? "Update Stage" : "Add Stage"}</span>
            </Button>

            {isEditing && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isLoading}
                className="flex items-center space-x-2"
              >
                <X className="h-4 w-4" />
                <span>Cancel</span>
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export default function PipelineManager({
  isOpen,
  onClose,
  selectedPipeline,
  onPipelineSelect,
}) {
  const {
    pipelines,
    createPipeline,
    updatePipeline,
    deletePipeline,
    reorderPipelineStages,
  } = usePipelines();

  const { createStage, updateStage, deleteStage } = useStages();
  const { createPipelineStage } = usePipelineStages();

  // Local state with optimistic updates
  const [localPipelines, setLocalPipelines] = useState([]);
  const [activePipeline, setActivePipeline] = useState(
    selectedPipeline || null
  );
  const [isReady, setIsReady] = useState(false);

  // Form states
  const [pipelineForm, setPipelineForm] = useState({
    name: "",
    description: "",
  });
  const [stageForm, setStageForm] = useState({
    name: "",
    color: "#3B82F6",
  });

  // UI states
  const [editingPipeline, setEditingPipeline] = useState(null);
  const [editingStage, setEditingStage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [optimisticStages, setOptimisticStages] = useState([]);

  // Initialize local state when pipelines change
  useEffect(() => {
    setLocalPipelines(pipelines);
  }, [pipelines]);

  // Set ready state for drag and drop
  useEffect(() => {
    const timer = setTimeout(() => setIsReady(true), 100);
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Update active pipeline when selectedPipeline changes
  useEffect(() => {
    if (selectedPipeline) {
      setActivePipeline(selectedPipeline);
    }
  }, [selectedPipeline]);

  // Get current pipeline stages (including optimistic ones)
  const currentPipelineStages = useCallback(() => {
    if (!activePipeline) return [];

    const realStages = activePipeline.pipeline_stages || [];
    const optimisticStageIds = optimisticStages.map((s) => s.id);

    // Filter out stages that are being optimistically deleted
    const filteredRealStages = realStages.filter(
      (stage) =>
        !optimisticStages.some(
          (opt) => opt.id === stage.id && opt.action === "delete"
        )
    );

    // Add optimistic stages
    const optimisticToAdd = optimisticStages.filter(
      (opt) => opt.action === "create"
    );

    return [...filteredRealStages, ...optimisticToAdd].sort(
      (a, b) => a.order - b.order
    );
  }, [activePipeline, optimisticStages]);

  // Form handlers
  const updateForm = useCallback((formType, field, value) => {
    if (formType === "pipeline") {
      setPipelineForm((prev) => ({ ...prev, [field]: value }));
    } else {
      setStageForm((prev) => ({ ...prev, [field]: value }));
    }
  }, []);

  const resetForm = useCallback((formType) => {
    if (formType === "pipeline") {
      setPipelineForm({ name: "", description: "" });
      setEditingPipeline(null);
    } else {
      setStageForm({ name: "", color: "#3B82F6" });
      setEditingStage(null);
    }
  }, []);

  // Pipeline handlers with optimistic updates
  const handlePipelineSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (editingPipeline) {
        // Optimistic update
        const optimisticPipeline = { ...editingPipeline, ...pipelineForm };
        setLocalPipelines((prev) =>
          prev.map((p) =>
            p.id === editingPipeline.id ? optimisticPipeline : p
          )
        );

        await updatePipeline(editingPipeline.id, pipelineForm);
        toast.success("Pipeline updated successfully!");
      } else {
        // Create new pipeline
        const newPipeline = await createPipeline(pipelineForm);

        // Add to local state immediately
        setLocalPipelines((prev) => [...prev, newPipeline]);
        setActivePipeline(newPipeline);

        toast.success("Pipeline created successfully!");
      }

      resetForm("pipeline");
    } catch (error) {
      toast.error("Failed to save pipeline. Please try again.");
      console.error("Pipeline error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditPipeline = (pipeline) => {
    setEditingPipeline(pipeline);
    setPipelineForm({ name: pipeline.name, description: pipeline.description });
  };

  const handleDeletePipeline = async (pipeline) => {
    if (
      !window.confirm(`Are you sure you want to delete "${pipeline.name}"?`)
    ) {
      return;
    }

    try {
      // Optimistic delete
      setLocalPipelines((prev) => prev.filter((p) => p.id !== pipeline.id));

      if (activePipeline?.id === pipeline.id) {
        setActivePipeline(null);
      }

      await deletePipeline(pipeline.id);
      toast.success("Pipeline deleted successfully!");
    } catch (error) {
      // Revert optimistic update
      setLocalPipelines((prev) => [...prev, pipeline]);
      toast.error("Failed to delete pipeline. Please try again.");
      console.error("Delete error:", error);
    }
  };

  // Stage handlers with optimistic updates
  const handleStageSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (editingStage) {
        // Update existing stage - PipelineStage has direct name field
        const optimisticStage = {
          ...editingStage,
          name: stageForm.name,
        };

        // Add optimistic update
        setOptimisticStages((prev) => [
          ...prev,
          { ...optimisticStage, action: "update" },
        ]);

        await updateStage(editingStage.id, {
          name: stageForm.name,
        });

        // Remove optimistic update
        setOptimisticStages((prev) =>
          prev.filter((s) => s.id !== editingStage.id)
        );

        toast.success("Stage updated successfully!");
      } else {
        // Create new stage
        const newStage = await createPipelineStage({
          pipeline: activePipeline.id,
          name: stageForm.name,
          order: currentPipelineStages().length,
        });

        // Create optimistic pipeline stage
        const optimisticPipelineStage = {
          id: `temp-${Date.now()}`,
          name: stageForm.name,
          order: currentPipelineStages().length,
          pipeline: activePipeline.id,
          action: "create",
        };

        setOptimisticStages((prev) => [...prev, optimisticPipelineStage]);

        // Remove optimistic update after real update
        setOptimisticStages((prev) =>
          prev.filter((s) => s.id !== optimisticPipelineStage.id)
        );

        toast.success("Stage added successfully!");
      }

      resetForm("stage");
    } catch (error) {
      // Remove optimistic updates on error
      setOptimisticStages((prev) =>
        prev.filter((s) => !s.action || s.action !== "create")
      );
      toast.error("Failed to save stage. Please try again.");
      console.error("Stage error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditStage = (stage) => {
    setEditingStage(stage);
    setStageForm({
      name: stage.name,
      color: stage.color || "#3B82F6",
    });
  };

  const handleDeleteStage = async (stage) => {
    if (!window.confirm(`Are you sure you want to delete "${stage.name}"?`)) {
      return;
    }

    try {
      // Add optimistic delete
      setOptimisticStages((prev) => [...prev, { ...stage, action: "delete" }]);

      await deleteStage(stage.id);

      // Remove optimistic delete
      setOptimisticStages((prev) => prev.filter((s) => s.id !== stage.id));

      toast.success("Stage deleted successfully!");
    } catch (error) {
      // Remove optimistic delete on error
      setOptimisticStages((prev) => prev.filter((s) => s.id !== stage.id));
      toast.error("Failed to delete stage. Please try again.");
      console.error("Delete stage error:", error);
    }
  };

  const moveStage = async (from, to) => {
    if (from === to) return;

    const stages = currentPipelineStages();
    const stageToMove = stages[from];
    if (!stageToMove) return;

    try {
      await reorderPipelineStages(activePipeline.id, stageToMove.id, to);
    } catch (error) {
      toast.error("Failed to reorder stages. Please try again.");
      console.error("Reorder error:", error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Pipeline Management
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {/* Pipelines Section */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Pipelines</h3>
              <Badge variant="secondary">{localPipelines.length} total</Badge>
            </div>

            {/* Pipeline Form */}
            <PipelineForm
              form={{
                ...pipelineForm,
                onChange: (field, value) =>
                  updateForm("pipeline", field, value),
              }}
              onSubmit={handlePipelineSubmit}
              onCancel={() => resetForm("pipeline")}
              isEditing={!!editingPipeline}
              isLoading={isSubmitting}
            />

            {/* Pipeline List */}
            <div className="space-y-3">
              {localPipelines.map((pipeline) => (
                <PipelineCard
                  key={pipeline.id}
                  pipeline={pipeline}
                  isActive={activePipeline?.id === pipeline.id}
                  onSelect={() => setActivePipeline(pipeline)}
                  onEdit={handleEditPipeline}
                  onDelete={handleDeletePipeline}
                  stageCount={pipeline.pipeline_stages?.length || 0}
                />
              ))}

              {localPipelines.length === 0 && (
                <Card className="border-dashed border-gray-300 bg-gray-50">
                  <CardContent className="p-8 text-center">
                    <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h4 className="text-lg font-medium text-gray-900 mb-2">
                      No Pipelines Yet
                    </h4>
                    <p className="text-gray-600 mb-4">
                      Create your first pipeline to get started with managing
                      deals.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {/* Stages Section */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Stages
                {activePipeline && (
                  <span className="text-sm font-normal text-gray-600 ml-2">
                    for {activePipeline.name}
                  </span>
                )}
              </h3>
              {activePipeline && (
                <Badge variant="secondary">
                  {currentPipelineStages().length} stages
                </Badge>
              )}
            </div>

            {activePipeline ? (
              <>
                {/* Stage Form */}
                <StageForm
                  form={{
                    ...stageForm,
                    onChange: (field, value) =>
                      updateForm("stage", field, value),
                  }}
                  onSubmit={handleStageSubmit}
                  onCancel={() => resetForm("stage")}
                  isEditing={!!editingStage}
                  isLoading={isSubmitting}
                />

                {/* Stages List */}
                <div className="space-y-2">
                  {currentPipelineStages().map((stage, index) => (
                    <StageRow
                      key={stage.id}
                      stage={stage}
                      index={index}
                      moveStage={moveStage}
                      onEdit={handleEditStage}
                      onDelete={handleDeleteStage}
                      isReady={isReady}
                      isOptimistic={optimisticStages.some(
                        (opt) => opt.id === stage.id
                      )}
                    />
                  ))}

                  {currentPipelineStages().length === 0 && (
                    <Card className="border-dashed border-gray-300 bg-gray-50">
                      <CardContent className="p-8 text-center">
                        <Palette className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <h4 className="text-lg font-medium text-gray-900 mb-2">
                          No Stages Yet
                        </h4>
                        <p className="text-gray-600 mb-4">
                          Add stages to your pipeline to organize your deals.
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </>
            ) : (
              <Card className="border-dashed border-gray-300 bg-gray-50">
                <CardContent className="p-8 text-center">
                  <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h4 className="text-lg font-medium text-gray-900 mb-2">
                    Select a Pipeline
                  </h4>
                  <p className="text-gray-600">
                    Choose a pipeline from the left to manage its stages.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Footer */}
        <Separator className="my-6" />
        <div className="flex justify-end space-x-3">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            onClick={() => {
              if (activePipeline) {
                onPipelineSelect(activePipeline);
              }
              onClose();
            }}
            disabled={!activePipeline}
          >
            Select Pipeline
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
