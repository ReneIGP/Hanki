import { useEffect, useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area"
import FileUploader from "../components/admin/FileUploader";
import ModelPerformanceMetrics from "../components/admin/ModelPerformanceMetrics";
import Retraining from "../components/admin/ReTrainingPanel";
import DataCollection from "@/components/admin/DataCollect";
import TrainingPanel from "../components/admin/TrainingPanel";
import {
  getModels,
  type TrainedModel,
  activateModel,
  trainModel,
  deleteModel,
} from "../services/models";

type tabs =
  | "overview"
  | "model-control"
  | "training"
  | "retraining"
  | "data-control"
  | "data-collection";

export function AdminDashboard() {
  const isAdmin = true;
  const [activeTab, setActiveTab] = useState<tabs>("overview");

  const [models, setModels] = useState<TrainedModel[]>([]);
  const [activeModelId, setActiveModelId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showConfirmation, setShowConfirmation] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);

  useEffect(() => {
    const fetchModels = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getModels();
        setModels(data);
        if (data.length > 0 && activeModelId == null) {
          let activeModel = data.find((model) => model.is_active === true);
          if (activeModel === undefined) {
            setActiveModelId(null);
          } else {
            setActiveModelId(activeModel.id);
          }
        }
      } catch (e: any) {
        setError(e?.message || "Failed to load models");
      } finally {
        setLoading(false);
      }
    };

    if (activeTab === "model-control") {
      fetchModels();
    }
  }, [activeTab]);

  const tableRows = useMemo(() => {
    return models.map((m) => ({
      id: m.id,
      name: m.name,
      version: "—",
      status: "Unknown",
      accuracy: "—",
    }));
  }, [models]);

  const handleModelClick = (modelId: number) => {
    if (modelId && modelId !== activeModelId) {
      setSelectedModelId(modelId);
      setShowConfirmation(true);
    }
  };

  const confirmModelSwitch = async () => {
    if (selectedModelId == null) return;
    try {
      await activateModel(selectedModelId);
      setActiveModelId(selectedModelId);
      alert("Active model updated successfully.");
      setShowConfirmation(false);
      setSelectedModelId(null);
    } catch (e: any) {
      setError(e?.message || "Failed to activate model");
    }
  };

  const cancelModelSwitch = () => {
    setShowConfirmation(false);
    setSelectedModelId(null);
  };

  const handleDeleteModel = async (e: React.MouseEvent, modelId: number) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      "Are you sure you want to delete this model?"
    );
    if (!confirmed) return;
    try {
      await deleteModel(modelId);
      setModels((prev) => prev.filter((m) => m.id !== modelId));
      if (activeModelId === modelId) {
        setActiveModelId(null);
      }
      alert("Model deleted successfully.");
    } catch (err: any) {
      alert(err?.message || "Failed to delete model");
    }
  };

  if (!isAdmin) {
    return <div className="p-8 text-red-600">Access Denied</div>;
  }

  const activeModelName = useMemo(() => {
    const found = models.find((m) => m.id === activeModelId);
    return found?.name ?? "—";
  }, [models, activeModelId]);

  const handleTrainModel = async (file: File) => {
    try {
      await trainModel(file);
      alert(
        "Training started. Redirecting to Model Control to view updates..."
      );
      setActiveTab("model-control");
    } catch (e: any) {
      alert(e?.message || "Failed to start training");
    }
  };

  return (
    <div className="flex w-full bg-white text-black overflow-hidden">
      {/* {showConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-md w-full">
            <h3 className="text-lg font-semibold mb-2">Confirm Model Switch</h3>
            <p className="text-sm text-gray-700 mb-4">
              Are you sure you want to switch from{" "}
              <strong>{activeModelName}</strong> to{" "}
              <strong>
                {models.find((m) => m.id === selectedModelId)?.name ?? "—"}
              </strong>
              ?
            </p>
            <div className="flex gap-4 justify-end">
              <button
                onClick={cancelModelSwitch}
                className="px-3 py-1 border rounded bg-gray-100 hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={confirmModelSwitch}
                className="px-3 py-1 border rounded bg-green-600 text-white hover:bg-green-700"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )} */}
      <Tabs onValueChange={(v) => console.log(v)}  defaultValue="overview" className="flex flex-row h-full w-full">
        <div className="w-80 border-r">
          <TabsList className="flex flex-col h-auto w-80 justify-start bg-transparent rounded-none p-4">
            <TabsTrigger
              className="w-full text-lg font-semibold data-[state=active]:bg-accent"
              value="overview"
            >
              Overview
            </TabsTrigger>
            <TabsTrigger
              className="w-full text-lg font-semibold data-[state=active]:bg-accent"
              value="model-control"
            >
              Model Control
            </TabsTrigger>
            <TabsTrigger
              className="w-full text-lg font-semibold data-[state=active]:bg-accent"
              value="training"
            >
              Training
            </TabsTrigger>
            <TabsTrigger
              className="w-full text-lg font-semibold data-[state=active]:bg-accent"
              value="retraining"
            >
              Retraining
            </TabsTrigger>
            <TabsTrigger
              className="w-full text-lg font-semibold data-[state=active]:bg-accent"
              value="data-control"
            >
              Data Control
            </TabsTrigger>
            <TabsTrigger
              className="w-full text-lg font-semibold data-[state=active]:bg-accent"
              value="data-collection"
            >
              Data Collection
            </TabsTrigger>
          </TabsList>
        </div>
        <div className="flex-1 h-full p-8">
          <TabsContent value="overview">
            <div>
              <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
                <strong>Current Active Model:</strong> {activeModelName}
              </div>
              <ModelPerformanceMetrics
                activeSessions={12}
                modelsDeployed={models.length}
              />
            </div>
          </TabsContent>
          <TabsContent value="model-control">
            <div>
              <h2 className="text-2xl font-bold mb-4">
                Model Control Dashboard
              </h2>
              <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
                <strong>Current Active Model:</strong> {activeModelName}
              </div>

              {loading && <div className="p-4">Loading models...</div>}

              {error && <div className="p-4 text-red-600">{error}</div>}

              {!loading && !error && (
                <>
                  <table className="w-full mt-4">
                    <thead>
                      <tr className="bg-gray-100 text-left">
                        <th className="p-2">Name</th>
                        <th className="p-2">Version</th>
                        <th className="p-2">Status</th>
                        <th className="p-2">Accuracy</th>
                        <th className="p-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tableRows.map((r, i) => (
                        <tr
                          key={i}
                          onClick={() => handleModelClick(r.id)}
                          className={`border-b cursor-pointer transition-colors hover:bg-gray-50 ${
                            activeModelId === r.id ? "bg-green-100" : ""
                          }`}
                        >
                          <td className="p-2">
                            {r.name}
                            {activeModelId === r.id && (
                              <span className="ml-2 text-green-600 font-bold">
                                ✓ Active
                              </span>
                            )}
                          </td>
                          <td className="p-2">{r.version}</td>
                          <td className="p-2">{r.status}</td>
                          <td className="p-2">{r.accuracy}</td>
                          <td className="p-2">
                            <button
                              onClick={(e) => handleDeleteModel(e, r.id)}
                              className="text-red-600 bg-transparent border-none cursor-pointer"
                              title="Delete model"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}

                      {tableRows.length === 0 && (
                        <tr>
                          <td colSpan={5} className="text-center p-4">
                            No models found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                  <p className="mt-4 text-sm text-gray-600">
                    Click on a model row to switch the active model
                  </p>
                </>
              )}
            </div>
          </TabsContent>
          <TabsContent value="retraining">
            <Retraining />
          </TabsContent>
          <TabsContent value="training">
            <TrainingPanel />
          </TabsContent>
          <TabsContent value="data-collection">
            <ScrollArea className="h-full">
              <DataCollection />
            </ScrollArea>
            
          </TabsContent>
          <TabsContent value="data-control">
            <FileUploader onUpload={handleTrainModel} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
