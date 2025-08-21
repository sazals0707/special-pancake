"use client";

import { useState, useRef, useEffect } from "react";
import { useDrop, useDrag } from "react-dnd";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Edit2, Check, X, Trash2, Heart } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import AddDealModal from "./AddDealModal";
import { usePipelineStages, useDeals } from "@/hooks/useDeals";
import { getRelativeTime } from "@/lib/dateUtils";

const ITEM_TYPE = "DEAL";

function DealItem({
  deal,
  index,
  onPersonClick,
  onRemoveDeal,
  onToggleFavorite,
}) {
  const ref = useRef(null);
  const [showRemove, setShowRemove] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isRemovingDeal, setIsRemovingDeal] = useState(false);

  const [{ isDragging }, drag] = useDrag({
    type: ITEM_TYPE,
    item: { id: deal.id, index, sourceStage: deal.pipeline_stage },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const opacity = isDragging ? 0.4 : 1;

  drag(ref);

  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // Determine display name and initials based on whether it's a business or person
  const isBusiness = deal.people_is_business;
  const displayName = isBusiness
    ? deal.people_business_name || deal.people_name || "Unknown Business"
    : deal.people_name || "Unknown Person";
  const initials = getInitials(displayName);

  const handleRemoveClick = (e) => {
    e.stopPropagation();
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (!isRemovingDeal) {
      setIsRemovingDeal(true);
      try {
        await onRemoveDeal(deal.id);
        setShowDeleteConfirm(false);
      } catch (error) {
        console.error("Error removing deal:", error);
      } finally {
        setIsRemovingDeal(false);
      }
    }
  };

  // Compute days in pipeline from created_at when backend value is missing
  const computeDaysFrom = (iso) => {
    if (!iso) return null;
    const diffMs = Date.now() - new Date(iso).getTime();
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return days < 0 ? 0 : days;
  };
  const daysInPipeline =
    typeof deal.days_in_pipeline === "number"
      ? deal.days_in_pipeline
      : computeDaysFrom(deal.created_at);

  return (
    <>
      <div
        ref={ref}
        style={{ opacity }}
        className="relative group cursor-grab"
        onClick={() => onPersonClick(deal.people)}
        onMouseEnter={() => setShowRemove(true)}
        onMouseLeave={() => setShowRemove(false)}
      >
        <div className="flex hover:shadow-2xl items-start py-2 bg-white rounded-md transition-all duration-200">
          <div className="flex-shrink-0 mr-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleFavorite) onToggleFavorite(deal.id);
              }}
              className={`w-8 h-8 rounded-full flex items-start justify-center transition-colors bg-white ${
                deal.is_favorite
                  ? "text-black"
                  : "text-gray-400 hover:text-black"
              }`}
              title={deal.is_favorite ? "Unfavorite" : "Mark as favorite"}
            >
              <Heart
                className={`w-4 h-4 ${deal.is_favorite ? "fill-black" : ""}`}
              />
            </button>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-900 truncate">
              {displayName}
            </p>
            {/* Compact meta row: x days in stage • y days in pipeline • Active ... */}
            <p
              className="text-[10px] text-gray-500 mt-0.5"
              title={`Created: ${new Date(deal.created_at).toLocaleString()}`}
            >
              {typeof deal.days_in_stage === "number" && (
                <span className="mr-1">{deal.days_in_stage} days in stage</span>
              )}
              {typeof daysInPipeline === "number" && (
                <>
                  <span className="mx-1">•</span>
                  <span>{daysInPipeline} days in pipeline</span>
                </>
              )}
              <span className="block">
                {deal.people_last_activity
                  ? (() => {
                      const diffMs =
                        Date.now() -
                        new Date(deal.people_last_activity).getTime();
                      const diffDays = Math.floor(
                        diffMs / (1000 * 60 * 60 * 24)
                      );
                      return diffDays <= 0
                        ? "Active today"
                        : `Active ${diffDays}d ago`;
                    })()
                  : "No activity"}
              </span>
            </p>
          </div>

          {/* Remove button - appears on hover */}
          {showRemove && (
            <button
              onClick={handleRemoveClick}
              className="absolute top-1/2 right-0 w-7 h-7 flex items-center justify-center rounded-full transition-colors duration-200 bg-white hover:bg-red-50 group/delete -translate-y-1/2"
              title="Remove from stage"
            >
              <Trash2 className="w-4 h-4 text-gray-400 group-hover/delete:text-red-500 transition-colors duration-200" />
            </button>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove {isBusiness ? "Business" : "Person"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{" "}
              <span className="font-semibold">{displayName}</span> from this
              stage? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRemovingDeal}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isRemovingDeal}
              className="bg-red-600 hover:bg-red-700"
            >
              {isRemovingDeal ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Removing...</span>
                </div>
              ) : (
                "Remove Person"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function StageColumn({
  stage,
  deals,
  onDealMove,
  onDealUpdate,
  onDealDelete,
  onAddDeal,
  people,
  onPersonClick,
  isDragging = false,
  isReordering = false,
  setColumnRef,
}) {
  const [{ isOver }, drop] = useDrop({
    accept: ITEM_TYPE,
    drop: (item) => {
      if (item.sourceStage !== stage.id) {
        onDealMove(item.id, item.sourceStage, stage.id);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  const [showAddModal, setShowAddModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(stage.name);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDeleteIcon, setShowDeleteIcon] = useState(false);
  const inputRef = useRef(null);
  const saveTimeoutRef = useRef(null);

  const { updatePipelineStage, deletePipelineStage } = usePipelineStages();
  const { removeDeal, toggleFavorite } = useDeals();

  // Update edit name when stage name changes
  useEffect(() => {
    setEditName(stage.name);
  }, [stage.name]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const handleEditStart = () => {
    setIsEditing(true);
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }, 100);
  };

  const handleEditSave = async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    if (isSaving || isUpdating) {
      return;
    }

    if (editName.trim() && editName.trim() !== stage.name) {
      saveTimeoutRef.current = setTimeout(async () => {
        setIsSaving(true);
        setIsUpdating(true);

        try {
          await updatePipelineStage(stage.id, { name: editName.trim() });
          setIsEditing(false);
        } catch (error) {
          console.error("Error updating stage:", error);
          setEditName(stage.name);
        } finally {
          setIsSaving(false);
          setIsUpdating(false);
        }
      }, 100);
    } else {
      setIsEditing(false);
      setEditName(stage.name);
    }
  };

  const handleEditCancel = () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    setIsEditing(false);
    setEditName(stage.name);
  };

  const handleDeleteStage = async () => {
    if (!isDeleting) {
      setIsDeleting(true);
      try {
        await deletePipelineStage(stage.id);
        setShowDeleteConfirm(false);
      } catch (error) {
        console.error("Error deleting stage:", error);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleRemoveDeal = async (dealId) => {
    try {
      await removeDeal(dealId);
    } catch (error) {
      console.error("Error removing deal:", error);
    }
  };

  const handleToggleFavorite = async (dealId) => {
    try {
      await toggleFavorite(dealId);
    } catch (error) {
      console.error("Error toggling favorite:", error);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      if (!isSaving && !isUpdating) {
        handleEditSave();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      handleEditCancel();
    }
  };

  return (
    <div
      ref={(node) => {
        drop(node);
        if (setColumnRef) {
          setColumnRef(stage.id, node);
        }
      }}
      className={`w-64 flex flex-col transition-all duration-200 group ${
        isOver ? "bg-gray-50" : "bg-gray-25"
      }`}
      style={{
        height: "calc(100vh - 200px)", // Set to viewport height minus header space
        minHeight: "600px", // Fallback minimum height
      }}
      onMouseEnter={() => setShowDeleteIcon(true)}
      onMouseLeave={() => setShowDeleteIcon(false)}
    >
      {/* Sticky Header */}
      <div className="sticky top-0 z-10 bg-inherit p-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 flex-1 min-w-0 mr-3">
            {isEditing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isSaving && !isUpdating) {
                    handleEditSave();
                  }
                }}
                className="flex items-center space-x-2 flex-1"
              >
                <Input
                  ref={inputRef}
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={handleKeyPress}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      e.stopPropagation();
                    }
                  }}
                  className="h-8 text-sm border-gray-200 focus:border-gray-400 focus:ring-1 focus:ring-gray-400/20 rounded flex-1"
                  disabled={isUpdating || isSaving}
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="ghost"
                  disabled={isUpdating || isSaving}
                  className="h-8 w-8 p-0 hover:bg-gray-100 hover:text-gray-700 rounded transition-colors flex-shrink-0"
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleEditCancel();
                  }}
                  disabled={isUpdating || isSaving}
                  className="h-8 w-8 p-0 hover:bg-gray-100 hover:text-gray-700 rounded transition-colors flex-shrink-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </form>
            ) : (
              <button
                onClick={handleEditStart}
                className="flex items-center space-x-2 w-fit max-w-[180px] text-left hover:bg-slate-800 px-3 py-1.5 rounded-full transition-all duration-200 group/button border border-slate-900 shadow-sm hover:shadow-md bg-slate-900"
              >
                <h3 className="text-xs font-normal text-white truncate group-hover/button:text-gray-200">
                  {stage.name}
                </h3>
                <div className="bg-white/20 text-xs backdrop-blur-sm text-white h-5 w-5 text-center rounded-full flex items-center justify-center flex-shrink-0">
                  {deals.length}
                </div>
                <Edit2 className="h-3 w-3 text-white opacity-0 group-hover/button:opacity-100 transition-opacity flex-shrink-0" />
              </button>
            )}
          </div>

          {/* Action Buttons - Only visible on hover */}
          {!isEditing && (
            <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-shrink-0">
              {/* Add People Button */}
              <Button
                variant="ghost"
                onClick={() => setShowAddModal(true)}
                className="h-6 w-6 p-0 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
                title="Add People"
              >
                <Plus className="h-3 w-3" />
              </Button>

              {/* Delete Stage Button */}
              {showDeleteIcon && (
                <AlertDialog
                  open={showDeleteConfirm}
                  onOpenChange={setShowDeleteConfirm}
                >
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 hover:bg-transparent hover:text-red-600 rounded transition-colors group"
                      title="Delete Stage"
                    >
                      <Trash2 className="h-4 w-4 text-gray-500 group-hover:text-red-500 transition-colors" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Stage</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete the stage "{stage.name}
                        "? This action cannot be undone and will remove all
                        deals in this stage.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={isDeleting}>
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDeleteStage}
                        disabled={isDeleting}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        {isDeleting ? (
                          <div className="flex items-center space-x-2">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>Deleting...</span>
                          </div>
                        ) : (
                          "Delete Stage"
                        )}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 p-0 pt-2 space-y-1">
        {/* Deals List */}
        {deals.map((deal, index) => (
          <DealItem
            key={deal.id}
            deal={deal}
            index={index}
            moveDeal={onDealMove}
            onDealUpdate={onDealUpdate}
            onDealDelete={onDealDelete}
            onPersonClick={onPersonClick}
            onRemoveDeal={handleRemoveDeal}
            onToggleFavorite={handleToggleFavorite}
          />
        ))}
      </div>

      {/* Add Deal Modal */}
      {showAddModal && (
        <AddDealModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSubmit={onAddDeal}
          pipelineStageId={stage.id}
          people={people}
        />
      )}
    </div>
  );
}
