import { useEffect, useMemo, useState } from "react";
import FileUploader from '../components/admin/FileUploader';
import ModelPerformanceMetrics from '../components/admin/ModelPerformanceMetrics';
import Retraining from '../components/admin/ReTrainingPanel';
import DataCollection from "@/components/admin/DataCollect";
import TrainingPanel from '../components/admin/TrainingPanel';
import { getModels, type TrainedModel, activateModel, trainModel, deleteModel } from "../services/models";


export default function AdminDashboard() {
    const isAdmin = true;

    const [activeTab, setActiveTab] = useState("overview");

    const [models, setModels] = useState<TrainedModel[]>([]);
    const [activeModelId, setActiveModelId] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [showConfirmation, setShowConfirmation] = useState(false);
    const [selectedModelId, setSelectedModelId] = useState<number | null>(null);

    const overviewCards = [
        { label: "Active Sessions", value: 12 },
        { label: "Models Deployed", value: models.length },
    ];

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

        if (activeTab === "model Control") {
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
        const confirmed = window.confirm("Are you sure you want to delete this model?");
        if (!confirmed) return;
        try {
            await deleteModel(modelId);
            setModels(prev => prev.filter(m => m.id !== modelId));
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
        const found = models.find(m => m.id === activeModelId);
        return found?.name ?? "—";
    }, [models, activeModelId]);

    const handleTrainModel = async (file: File) => {
        try {
            await trainModel(file);
            alert("Training started. Redirecting to Model Control to view updates...");
            setActiveTab("model Control");
        } catch (e: any) {
            alert(e?.message || "Failed to start training");
        }
    };

    return (
        <div className="flex min-h-[calc(100vh-64px)] w-full overflow-hidden relative bg-white text-black">
            {showConfirmation && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg shadow-lg max-w-md w-full">
                        <h3 className="text-lg font-semibold mb-2">Confirm Model Switch</h3>
                        <p className="text-sm text-gray-700 mb-4">
                            Are you sure you want to switch from <strong>{activeModelName}</strong> to <strong>{models.find(m => m.id === selectedModelId)?.name ?? "—"}</strong>?
                        </p>
                        <div className="flex gap-4 justify-end">
                            <button onClick={cancelModelSwitch} className="px-3 py-1 border rounded bg-gray-100 hover:bg-gray-200">
                                Cancel
                            </button>
                            <button onClick={confirmModelSwitch} className="px-3 py-1 border rounded bg-green-600 text-white hover:bg-green-700">
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <aside className="w-64 p-6 bg-white border-r border-gray-200 shadow-sm h-[calc(100vh-64px)] sticky top-0 overflow-auto">
                <div className="flex items-center gap-3 mb-6">
                    <div className="h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 font-semibold">AD</div>
                    <div>
                        <h3 className="text-lg font-semibold">Admin</h3>
                        <div className="text-sm text-gray-500">Administrator Dashboard</div>
                    </div>
                </div>

                <nav className="flex flex-col gap-2">
                    {[
                        { key: 'overview', label: 'Overview' },
                        { key: 'model Control', label: 'Model Control' },
                        { key: 'training', label: 'Training' },
                        { key: 'retraining', label: 'Retraining' },
                        { key: 'data collection', label: 'Data Collection' },
                    ].map(item => (
                        <button
                            key={item.key}
                            onClick={() => setActiveTab(item.key)}
                            className={`text-left px-3 py-2 rounded-md transition-all ${activeTab === item.key ? 'bg-green-100 text-green-800' : 'text-gray-700 hover:bg-gray-100'}`}>
                            {item.label}
                        </button>
                    ))}
                </nav>
            </aside>

            <main className="flex-1 p-8 overflow-y-auto max-h-[calc(100vh-64px)]">

                {activeTab === "overview" && (
                    <div>
                        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
                            <strong>Current Active Model:</strong> {activeModelName}
                        </div>

                        <ModelPerformanceMetrics
                            activeSessions={12}
                            modelsDeployed={models.length}
                        />
                    </div>
                )}

                {activeTab === "model Control" && (
                    <div>
                        <h2 className="text-2xl font-bold mb-4">Model Control Dashboard</h2>
                        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
                            <strong>Current Active Model:</strong> {activeModelName}
                        </div>

                        {loading && (
                            <div className="p-4">Loading models...</div>
                        )}

                        {error && (
                            <div className="p-4 text-red-600">{error}</div>
                        )}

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
                                                className={`border-b cursor-pointer transition-colors hover:bg-gray-50 ${activeModelId === r.id ? 'bg-green-100' : ''}`}
                                            >
                                                <td className="p-2">
                                                    {r.name}
                                                    {activeModelId === r.id && (
                                                        <span className="ml-2 text-green-600 font-bold">✓ Active</span>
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
                )}

                {activeTab === "retraining" && (
                    <div>
                        <Retraining />
                    </div>
                )}

                {activeTab === "training" && (
                    <div>
                        <TrainingPanel />
                    </div>
                )}

                {activeTab === "data Control" && (
                    <div className="p-4">
                        <FileUploader onUpload={handleTrainModel} />
                    </div>
                )}

                {activeTab === "data collection" && (
                    <div>
                        <DataCollection />
                    </div>
                )}
            </main>
        </div>
    );
}