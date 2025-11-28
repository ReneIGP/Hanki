import { useState } from "react";
import "../components/AdminDashboard.css";
import FileUploader from '../components/FileUploader';
import ModelPerformanceMetrics from '../components/ModelPerformanceMetrics';

 
export default function AdminDashboard() {
    const isAdmin = true;

    const [activeTab, setActiveTab] = useState("overview");
    const modelRows = [
        { name: "ASL Model v1", version: "1.0.0", status: "Active", accuracy: "92.5%" },
        { name: "ASL Model v2", version: "2.0.0-beta", status: "Testing", accuracy: "94.1%" },
    ];

    const [activeModel, setActiveModel] = useState<string>(modelRows[0].name);
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [selectedModel, setSelectedModel] = useState<string | null>(null);

    const overviewCards = [
        { label: "Active Sessions", value: 12 },
        { label: "Models Deployed", value: modelRows.length },
    ];

    const handleModelClick = (modelName: string) => {
        if (modelName && modelName !== activeModel) {
            setSelectedModel(modelName);
            setShowConfirmation(true);
        }
    };

    const confirmModelSwitch = () => {
        if (selectedModel) {
            setActiveModel(selectedModel);
        }
        setShowConfirmation(false);
        setSelectedModel(null);
    };

    const cancelModelSwitch = () => {
        setShowConfirmation(false);
        setSelectedModel(null);
    };

    if (!isAdmin) {
        return <div className="access-denied">Access Denied</div>;
    }

    return (
        <div className="admin-container">
            {showConfirmation && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3 className="modal-title">Confirm Model Switch</h3>
                        <p className="modal-text">
                            Are you sure you want to switch from <strong>{activeModel}</strong> to{" "}
                            <strong>{selectedModel}</strong>?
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
                </div>
            </aside>

            <main className="admin-main">
                <h2 className="page-title">{activeTab.toUpperCase()}</h2>

                {activeTab === "overview" && (
                    <div>
                        <div className="active-model-banner">
                            <strong>Current Active Model:</strong> {activeModel}
                        </div>

                        <ModelPerformanceMetrics />
                        
                        <div className="overview-cards">
                            {overviewCards.map((c, i) => (
                                <div key={i} className="overview-card">
                                    <div className="card-label">{c.label}</div>
                                    <div className="card-value">{c.value}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === "model Control" && ( 
                    <div>
                        <div className="active-model-banner">
                            <strong>Current Active Model:</strong> {activeModel}
                        </div>
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Version</th>
                                    <th>Status</th>
                                    <th>Accuracy</th>
                                </tr>
                            </thead>
                            <tbody>
                                {modelRows.map((r, i) => (
                                    <tr
                                        key={i}
                                        onClick={() => handleModelClick(r.name)}
                                        className={`model-row ${activeModel === r.name ? 'active' : ''}`}
                                    >
                                        <td>
                                            {r.name}
                                            {activeModel === r.name && (
                                                <span className="active-badge">✓ Active</span>
                                            )}
                                        </td>
                                        <td>{r.version}</td>
                                        <td>{r.status}</td>
                                        <td>{r.accuracy}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <p className="helper-text">
                            Click on a model row to switch the active model
                        </p>
                    </div>
                )}

                {activeTab === "data Control" && (
                    <div className="data-tab">
                        <FileUploader apiEndpoint="http://localhost:5173/admin/" />
                    </div>
                )}
            </main>
        </div>
    );
}