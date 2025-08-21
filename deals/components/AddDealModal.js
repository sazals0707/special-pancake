"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Search, User, X, Building } from "lucide-react";

export default function AddDealModal({
  isOpen,
  onClose,
  onSubmit,
  pipelineStageId,
}) {
  const [formData, setFormData] = useState({
    people: "",
    pipeline_stage: pipelineStageId || "",
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [peopleResults, setPeopleResults] = useState([]);
  const [selectedPersonData, setSelectedPersonData] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const searchTimeoutRef = useRef(null);
  const { data: session } = useSession();
  const containerRef = useRef(null);

  // Use selectedPersonData if available, otherwise find in peopleResults
  const selectedPerson =
    selectedPersonData ||
    peopleResults.find((person) => person.id === formData.people);

  // Fetch people based on search query
  const searchPeople = async (query) => {
    if (!query.trim()) {
      setPeopleResults([]);
      setShowResults(false);
      return;
    }
    setIsSearching(true);
    setError("");
    try {
      const response = await fetch(
        `${
          process.env.NEXT_PUBLIC_API_URL
        }/api/people/search/?q=${encodeURIComponent(query)}`,
        {
          headers: {
            Authorization: `Bearer ${session?.accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch people");
      const data = await response.json();

      // Sort by business priority
      const sortedData = (data || []).sort((a, b) => {
        // Prioritize business contacts
        if (a.is_business && !b.is_business) return -1;
        if (!a.is_business && b.is_business) return 1;
        // If both are business or both are individual, sort by name
        const aName = a.is_business
          ? a.business_name
          : `${a.first_name} ${a.last_name}`;
        const bName = b.is_business
          ? b.business_name
          : `${b.first_name} ${b.last_name}`;
        return aName.localeCompare(bName);
      });

      setPeopleResults(sortedData);
      setShowResults(true);
    } catch (error) {
      setError("Failed to search people. Please try again.");
      setPeopleResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Debounce people search
  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      if (searchQuery.trim() && !selectedPerson) {
        searchPeople(searchQuery);
      } else {
        setPeopleResults([]);
        setShowResults(false);
      }
    }, 300);
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchQuery, session?.accessToken, selectedPerson]);

  // Handle click outside to close results
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setShowResults(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Set default stage when modal opens
  useEffect(() => {
    if (pipelineStageId && isOpen) {
      setFormData((prev) => ({ ...prev, pipeline_stage: pipelineStageId }));
    }
  }, [pipelineStageId, isOpen]);

  // Reset form and search when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      setPeopleResults([]);
      setSelectedPersonData(null);
      setShowResults(false);
      setIsSubmitting(false);
      setError("");
      setFormData({
        people: "",
        pipeline_stage: pipelineStageId || "",
      });
    }
  }, [isOpen, pipelineStageId]);

  // Don't render if modal is not open
  if (!isOpen) {
    return null;
  }

  const handlePersonSelect = (person) => {
    setFormData((prev) => ({ ...prev, people: person.id }));
    setSelectedPersonData(person); // Store the selected person data
    setSearchQuery(""); // Clear search query to prevent re-searching
    setShowResults(false);
    setPeopleResults([]); // Clear results when person is selected
    setIsSearching(false); // Stop any ongoing search
  };

  const handleClearSelection = () => {
    setFormData((prev) => ({ ...prev, people: "" }));
    setSelectedPersonData(null); // Clear the selected person data
    setSearchQuery("");
    setPeopleResults([]);
    setShowResults(false);
    setIsSearching(false);
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    // Clear selection if user starts typing again
    if (formData.people) {
      setFormData((prev) => ({ ...prev, people: "" }));
      setSelectedPersonData(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return; // Prevent multiple submissions

    if (!formData.people || !formData.pipeline_stage) {
      alert("Please select a person");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
      onClose();
      setFormData({
        people: "",
        pipeline_stage: pipelineStageId || "",
      });
    } catch (error) {
      console.error("Error creating deal:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    onClose();
    setFormData({
      people: "",
      pipeline_stage: pipelineStageId || "",
    });
  };

  const getDisplayName = (person) => {
    if (person.is_business) {
      const contactName =
        person.first_name && person.last_name
          ? ` (${person.first_name} ${person.last_name})`
          : "";
      return `${person.business_name || "Unnamed Business"}${contactName}`;
    }
    return `${person.first_name} ${person.last_name}`;
  };

  const getSecondaryInfo = (person) => {
    return person.email || person.phone || "No contact info";
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-gray-900">
            Search Person to Add to Deal
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Person Selection */}
          <div>
            <div className="relative" ref={containerRef}>
              {selectedPerson ? (
                // Show selected person with remove button
                <div className="mt-2 p-2 border border-gray-200 rounded-md bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                        {selectedPerson.is_business ? (
                          <Building className="h-4 w-4 text-gray-600" />
                        ) : (
                          <User className="h-4 w-4 text-gray-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-gray-900 text-sm">
                          {getDisplayName(selectedPerson)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {getSecondaryInfo(selectedPerson)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      className="text-gray-400 hover:text-gray-600 rounded p-1 transition-colors"
                      title="Remove selection"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ) : (
                // Show search input when no person is selected
                <div className="relative mt-2">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <Search className="h-4 w-4 text-gray-400" />
                  </div>
                  <Input
                    id="people"
                    placeholder="Search people or businesses..."
                    value={searchQuery}
                    onChange={handleSearchChange}
                    className="pl-10 pr-10 border-gray-200 focus:border-gray-400 focus:ring-1 focus:ring-gray-400"
                    onFocus={() => searchQuery.trim() && setShowResults(true)}
                  />
                  {isSearching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" />
                    </div>
                  )}

                  {/* Loading State */}
                  {isSearching && searchQuery.trim() && (
                    <div className="absolute z-[9999] top-full left-0 right-0 mt-1 bg-white rounded-md border border-gray-200 shadow-sm">
                      <div className="px-3 py-2 text-sm text-gray-500">
                        Searching...
                      </div>
                    </div>
                  )}

                  {/* Search Results Dropdown */}
                  {showResults &&
                    searchQuery.trim() &&
                    !isSearching &&
                    peopleResults.length > 0 && (
                      <div className="absolute z-[9999] top-full left-0 right-0 mt-1 bg-white rounded-md border border-gray-200 shadow-sm max-h-60 overflow-y-auto">
                        {peopleResults.map((person) => (
                          <button
                            key={person.id}
                            type="button"
                            onClick={() => handlePersonSelect(person)}
                            className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center space-x-2 transition-colors"
                          >
                            <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center">
                              {person.is_business ? (
                                <Building className="h-3 w-3 text-gray-600" />
                              ) : (
                                <User className="h-3 w-3 text-gray-600" />
                              )}
                            </div>
                            <div>
                              <div className="font-medium text-gray-900 text-sm">
                                {getDisplayName(person)}
                              </div>
                              <div className="text-xs text-gray-500">
                                {getSecondaryInfo(person)}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                  {/* No Results Message */}
                  {showResults &&
                    searchQuery.trim() &&
                    !isSearching &&
                    peopleResults.length === 0 && (
                      <div className="absolute z-[9999] top-full left-0 right-0 mt-1 bg-white rounded-md border border-gray-200 shadow-sm">
                        <div className="px-3 py-2 text-sm text-gray-500">
                          No people found
                        </div>
                      </div>
                    )}
                </div>
              )}
              {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !formData.people}
              className="bg-black hover:bg-gray-800 text-white"
            >
              {isSubmitting ? "Creating..." : "Add to Deal"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
