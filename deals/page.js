"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { usePipelines, useDeals } from "@/hooks/useDeals";
import { usePeople } from "@/hooks/usePeople";
import PipelineSelector from "./components/PipelineSelector";
import KanbanBoard from "./components/KanbanBoard";
import ManagePipelinesModal from "./components/ManagePipelinesModal";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";

export default function DealsPage() {
  const { data: session, status } = useSession();
  const [selectedPipeline, setSelectedPipeline] = useState(null);
  const [showManagePipelinesModal, setShowManagePipelinesModal] =
    useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Get pipeline from URL directly
  const pipelineFromUrl = searchParams.get("pipeline");

  const {
    pipelines,
    isLoading: pipelinesLoading,
    createPipeline,
    updatePipeline,
    deletePipeline,
    refetchPipelines,
  } = usePipelines();

  // Get people data for the KanbanBoard
  const { people, isLoading: peopleLoading, fetchPeople } = usePeople();

  // Get deals for selected pipeline
  const {
    deals,
    isLoading: dealsLoading,
    createDeal,
    updateDeal,
    deleteDeal,
    moveDealToStage,
  } = useDeals({ pipeline: selectedPipeline?.id });

  // Handle pipeline selection and URL sync
  const handlePipelineSelect = (pipeline) => {
    setSelectedPipeline(pipeline);
    router.push(`/dashboard/deals?pipeline=${pipeline.id}`, {
      scroll: false,
    });
  };

  // Handle pipeline selection based on URL or first available
  useEffect(() => {
    if (pipelines.length > 0) {
      // Check if there's a pipeline ID in the URL
      if (pipelineFromUrl) {
        // Convert both to strings for comparison to handle type mismatches
        const urlPipeline = pipelines.find(
          (p) => String(p.id) === String(pipelineFromUrl)
        );
        if (urlPipeline) {
          setSelectedPipeline(urlPipeline);
          return;
        }
      }
      // If no URL parameter or URL pipeline not found, select first pipeline
      if (!selectedPipeline) {
        setSelectedPipeline(pipelines[0]);
      }
    }
  }, [pipelines, pipelineFromUrl]);

  // Additional effect to handle URL changes when already on the page
  useEffect(() => {
    if (pipelines.length > 0 && pipelineFromUrl) {
      const urlPipeline = pipelines.find(
        (p) => String(p.id) === String(pipelineFromUrl)
      );
      if (
        urlPipeline &&
        (!selectedPipeline || selectedPipeline.id !== urlPipeline.id)
      ) {
        setSelectedPipeline(urlPipeline);
      }
    }
  }, [pipelineFromUrl, pipelines, selectedPipeline]);

  // Ensure we always have a selected pipeline if pipelines exist
  useEffect(() => {
    if (pipelines.length > 0 && selectedPipeline) {
      // Check if the selected pipeline still exists in the pipelines array
      const pipelineExists = pipelines.some(
        (p) => p.id === selectedPipeline.id
      );
      if (!pipelineExists) {
        // If the selected pipeline no longer exists, select the first available one
        setSelectedPipeline(pipelines[0]);
      }
    }
  }, [pipelines, selectedPipeline]);

  // Update selected pipeline when pipelines data changes
  useEffect(() => {
    if (selectedPipeline && pipelines.length > 0) {
      const updatedPipeline = pipelines.find(
        (p) => p.id === selectedPipeline.id
      );
      if (
        updatedPipeline &&
        JSON.stringify(updatedPipeline) !== JSON.stringify(selectedPipeline)
      ) {
        setSelectedPipeline(updatedPipeline);
      }
    }
  }, [pipelines, selectedPipeline]);

  const handleCreatePipeline = async (pipelineData) => {
    try {
      const newPipeline = await createPipeline(pipelineData);
      // Auto-select the newly created pipeline
      handlePipelineSelect(newPipeline);
      return newPipeline;
    } catch (error) {
      console.error("Error creating pipeline:", error);
      throw error;
    }
  };

  const handleUpdatePipeline = async (pipelineId, pipelineData) => {
    try {
      const updatedPipeline = await updatePipeline(pipelineId, pipelineData);
      // Update the selected pipeline if it's the one being edited
      if (selectedPipeline?.id === pipelineId) {
        setSelectedPipeline(updatedPipeline);
      }
      return updatedPipeline;
    } catch (error) {
      console.error("Error updating pipeline:", error);
      throw error;
    }
  };

  const handleDeletePipeline = async (pipelineId) => {
    try {
      await deletePipeline(pipelineId);
      // If the deleted pipeline was selected, select the first available pipeline
      if (selectedPipeline?.id === pipelineId) {
        const remainingPipelines = pipelines.filter((p) => p.id !== pipelineId);
        if (remainingPipelines.length > 0) {
          handlePipelineSelect(remainingPipelines[0]);
        } else {
          setSelectedPipeline(null);
        }
      }
    } catch (error) {
      console.error("Error deleting pipeline:", error);
      throw error;
    }
  };

  if (status === "loading" || pipelinesLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-600"></div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <div className="text-center">
          <h2 className="text-2xl font-medium mb-4 text-gray-900">
            Access Denied
          </h2>
          <p className="text-gray-600">Please sign in to access deals.</p>
        </div>
      </div>
    );
  }

  if (pipelines.length === 0) {
    return (
      <>
        <div className="text-center py-12">
          <div className="max-w-md mx-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No Pipelines Found
            </h3>
            <p className="text-gray-600 mb-6">
              Create a pipeline to get started.
            </p>
            <Button
              onClick={() => setShowManagePipelinesModal(true)}
              className="bg-secondary rounded-full hover:border-2 hover:border-secondary hover:bg-white hover:text-secondary text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Pipeline
            </Button>
          </div>
        </div>

        <ManagePipelinesModal
          isOpen={showManagePipelinesModal}
          onClose={() => setShowManagePipelinesModal(false)}
          pipelines={pipelines}
          onCreatePipeline={handleCreatePipeline}
          onUpdatePipeline={handleUpdatePipeline}
          onDeletePipeline={handleDeletePipeline}
          selectedPipeline={selectedPipeline}
          onSelectPipeline={setSelectedPipeline}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen px-1 lg:px-6 flex flex-col">
      <div className="py-3 flex-shrink-0">
        <PipelineSelector
          pipelines={pipelines}
          selectedPipeline={selectedPipeline}
          onSelectPipeline={handlePipelineSelect}
          onManagePipelines={() => setShowManagePipelinesModal(true)}
          isLoading={pipelinesLoading}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {selectedPipeline ? (
          <KanbanBoard
            pipeline={selectedPipeline}
            deals={deals}
            onDealMove={(dealId, fromStageId, toStageId) => {
              moveDealToStage(dealId, toStageId);
            }}
            onDealUpdate={(dealId, data) => {
              updateDeal(dealId, data);
            }}
            onDealDelete={(dealId) => {
              deleteDeal(dealId);
            }}
            onAddDeal={(data) => {
              createDeal(data);
            }}
            people={people}
            onPeopleRefetch={fetchPeople}
          />
        ) : (
          <div className="text-center py-12">
            <div className="max-w-md mx-auto">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No Pipeline Selected
              </h3>
              <p className="text-gray-600 mb-6">
                Select a pipeline to view your deals or create a new one to get
                started.
              </p>
              <Button
                onClick={() => setShowManagePipelinesModal(true)}
                className="bg-secondary rounded-full hover:bg-gray-800 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Pipeline
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Manage Pipelines Modal */}
      <ManagePipelinesModal
        isOpen={showManagePipelinesModal}
        onClose={() => setShowManagePipelinesModal(false)}
        pipelines={pipelines}
        onCreatePipeline={handleCreatePipeline}
        onUpdatePipeline={handleUpdatePipeline}
        onDeletePipeline={handleDeletePipeline}
        selectedPipeline={selectedPipeline}
        onSelectPipeline={setSelectedPipeline}
      />
    </div>
  );
}
