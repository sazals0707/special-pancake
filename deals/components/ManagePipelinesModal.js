"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Edit2, Trash2, Plus, Check, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2 } from "lucide-react";

export default function ManagePipelinesModal({
  isOpen,
  onClose,
  pipelines,
  onCreatePipeline,
  onUpdatePipeline,
  onDeletePipeline,
  selectedPipeline,
  onSelectPipeline,
}) {
  const [formData, setFormData] = useState({ name: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [editingPipeline, setEditingPipeline] = useState(null);
  const [editName, setEditName] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [pipelineToDelete, setPipelineToDelete] = useState(null);

  const handleClose = () => {
    if (!isSubmitting && !isUpdating && !isDeleting) {
      setFormData({ name: "" });
      setErrors({});
      setEditingPipeline(null);
      setEditName("");
      setPipelineToDelete(null);
      setShowDeleteConfirm(false);
      onClose();
    }
  };

  const handleCreatePipeline = async (e) => {
    e.preventDefault();

    // Validate form
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = "Pipeline name is required";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const newPipeline = await onCreatePipeline({
        name: formData.name.trim(),
      });
      setFormData({ name: "" });
      // Auto-select the newly created pipeline
      onSelectPipeline(newPipeline);
      // Close the modal after successful creation
      onClose();
    } catch (error) {
      console.error("Error creating pipeline:", error);
      setErrors({ submit: "Failed to create pipeline. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditStart = (pipeline) => {
    setEditingPipeline(pipeline.id);
    setEditName(pipeline.name);
  };

  const handleEditSave = async (pipeline) => {
    if (editName.trim() && editName.trim() !== pipeline.name && !isUpdating) {
      setIsUpdating(true);
      try {
        const updatedPipeline = await onUpdatePipeline(pipeline.id, {
          name: editName.trim(),
        });
        setEditingPipeline(null);
        setEditName("");

        // Update selected pipeline if it's the one being edited
        if (selectedPipeline?.id === pipeline.id) {
          // Use the returned updated pipeline data instead of manually constructing it
          onSelectPipeline(updatedPipeline);
        }
      } catch (error) {
        console.error("Error updating pipeline:", error);
        setEditName(pipeline.name);
      } finally {
        setIsUpdating(false);
      }
    } else {
      setEditingPipeline(null);
      setEditName("");
    }
  };

  const handleEditCancel = () => {
    setEditingPipeline(null);
    setEditName("");
  };

  const handleDeleteClick = (pipeline) => {
    setPipelineToDelete(pipeline);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!pipelineToDelete) return;

    setIsDeleting(true);
    try {
      await onDeletePipeline(pipelineToDelete.id);
      setShowDeleteConfirm(false);
      setPipelineToDelete(null);
      // If the deleted pipeline was selected, select the first available pipeline
      if (selectedPipeline?.id === pipelineToDelete.id) {
        const remainingPipelines = pipelines.filter(
          (p) => p.id !== pipelineToDelete.id
        );
        if (remainingPipelines.length > 0) {
          onSelectPipeline(remainingPipelines[0]);
        }
      }
    } catch (error) {
      console.error("Error deleting pipeline:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleKeyDown = (e, pipeline) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleEditSave(pipeline);
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleEditCancel();
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              Manage Pipelines
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Create New Pipeline Section */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-900">
                Create New Pipeline
              </h3>
              <form onSubmit={handleCreatePipeline} className="space-y-3">
                <div className="flex space-x-2 w-full">
                  <Input
                    id="pipeline-name"
                    type="text"
                    placeholder="Enter pipeline name..."
                    value={formData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    className={`h-9 ${
                      errors.name ? "border-red-500 focus:border-red-500" : ""
                    }`}
                    disabled={isSubmitting}
                  />
                  <Button
                    type="submit"
                    disabled={isSubmitting || !formData.name.trim()}
                    className="h-9 px-4 bg-secondary hover:bg-gray-800 text-white"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {errors.name && (
                  <p className="text-sm text-red-600">{errors.name}</p>
                )}
                {errors.submit && (
                  <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
                    {errors.submit}
                  </div>
                )}
              </form>
            </div>

            {/* Existing Pipelines Section */}
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-900">
                Existing Pipelines
              </h3>
              {pipelines.length === 0 ? (
                <p className="text-sm text-gray-500 italic">
                  No pipelines created yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {pipelines.map((pipeline) => (
                    <div
                      key={pipeline.id}
                      className="group flex items-center justify-between bg-gray-100 px-4 rounded-md py-2 transition-all duration-200"
                    >
                      {editingPipeline === pipeline.id ? (
                        <div className="flex items-center space-x-2 flex-1">
                          <Input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onKeyDown={(e) => handleKeyDown(e, pipeline)}
                            className="flex-1 h-8 text-sm"
                            disabled={isUpdating}
                            autoFocus
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditSave(pipeline)}
                            disabled={isUpdating}
                            className="h-8 w-8 p-0 hover:bg-green-50 hover:text-green-600"
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleEditCancel}
                            disabled={isUpdating}
                            className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center space-x-3 flex-1">
                            <span className="text-sm font-medium text-gray-900">
                              {pipeline.name}
                            </span>
                          </div>
                          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEditStart(pipeline)}
                              className="h-8 w-8 p-0 text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteClick(pipeline)}
                              className="h-8 w-8 p-0 text-gray-400 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting || isUpdating || isDeleting}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Pipeline</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the pipeline "
              {pipelineToDelete?.name}"? This action cannot be undone and will
              remove all stages and deals in this pipeline.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
