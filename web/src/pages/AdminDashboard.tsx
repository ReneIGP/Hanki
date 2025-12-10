import { useEffect, useMemo, useState } from "react";
import "../components/admin/AdminDashboard.css";
import FileUploader from '../components/admin/FileUploader';
import ModelPerformanceMetrics from '../components/admin/ModelPerformanceMetrics';
import Retraining from '../components/admin/ReTrainingPanel'; 
import DataCollection from "@/components/admin/DataCollect";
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
                    setActiveModelId(data[0].id);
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
        return <div className="access-denied">Access Denied</div>;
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
        <div className="admin-container">
            {showConfirmation && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3 className="modal-title">Confirm Model Switch</h3>
                        <p className="modal-text">
                            Are you sure you want to switch from <strong>{activeModelName}</strong> to{" "}
                            <strong>{models.find(m => m.id === selectedModelId)?.name ?? "—"}</strong>?
                        </p>
                        <div className="modal-buttons">
                            <button onClick={cancelModelSwitch} className="btn-cancel">
                                Cancel
                            </button>
                            <button onClick={confirmModelSwitch} className="btn-confirm">
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <aside className="admin-sidebar">
                <h3>Admin</h3>
                <div className="sidebar-nav">
                    <button onClick={() => setActiveTab("overview")}>Overview</button>
                    <button onClick={() => setActiveTab("model Control")}>Model Control</button>
                    <button onClick={() => setActiveTab("data Control")}>Data Control</button>
                    <button onClick={() => setActiveTab("retraining")}>Retraining</button>
                    <button onClick={() => setActiveTab("data collection")}>Data Collection</button>
                </div>
            </aside>

            <main className="admin-main">
                <h2 className="page-title">{activeTab.toUpperCase()}</h2>

                {activeTab === "overview" && (
                    <div>
                        <div className="active-model-banner">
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
                        <div className="active-model-banner">
                            <strong>Current Active Model:</strong> {activeModelName}
                        </div>

                        {loading && (
                            <div style={{ padding: "1rem" }}>Loading models...</div>
                        )}

                        {error && (
                            <div className="error" style={{ padding: "1rem", color: "red" }}>{error}</div>
                        )}

                        {!loading && !error && (
                            <>
                                <table className="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Version</th>
                                            <th>Status</th>
                                            <th>Accuracy</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tableRows.map((r, i) => (
                                            <tr
                                                key={i}
                                                onClick={() => handleModelClick(r.id)}
                                                className={`model-row ${activeModelId === r.id ? 'active' : ''}`}
                                            >
                                                <td>
                                                    {r.name}
                                                    {activeModelId === r.id && (
                                                        <span className="active-badge">✓ Active</span>
                                                    )}
                                                </td>
                                                <td>{r.version}</td>
                                                <td>{r.status}</td>
                                                <td>{r.accuracy}</td>
                                                <td>
                                                    <button
                                                        onClick={(e) => handleDeleteModel(e, r.id)}
                                                        style={{
                                                            color: 'red',
                                                            background: 'transparent',
                                                            border: 'none',
                                                            cursor: 'pointer'
                                                        }}
                                                        title="Delete model"
                                                    >
                                                        Delete
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}

                                        {tableRows.length === 0 && (
                                            <tr>
                                                <td colSpan={5} style={{ textAlign: "center", padding: "1rem" }}>
                                                    No models found
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                                <p className="helper-text">
                                    Click on a model row to switch the active model
                                </p>
                            </>
                        )}
                    </div>
                )}

                {activeTab === "retraining" && (
                    <div className="retraining-tab">
                        <Retraining />
                    </div>
                )}

                {activeTab === "data Control" && (
                    <div className="data-tab">
                        <FileUploader onUpload={handleTrainModel} />
                    </div>
                )}

                   {activeTab === "data collection" && (
                    <div className="data-collection-tab">
                        <DataCollection/>
                    </div>
                )}
            </main>
        </div>
    );
}