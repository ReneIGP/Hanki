import { useState } from "react";
import "./AdminDashboard.css"; 

export default function AdminDashboard() {
    const isAdmin = true;

    const [activeTab, setActiveTab] = useState("overview");

    const overviewCards = [
        { label: "Active Sessions", value: 12 },
        { label: "Models Deployed", value: 2 },
    ];

    const modelRows = [
        { name: "ASL Model v1", version: "1.0.0", status: "Active", accuracy: "92.5%" },
        { name: "ASL Model v2", version: "2.0.0-beta", status: "Testing", accuracy: "94.1%" },
    ];

    if (!isAdmin) {
        return <div style={{ padding: "2rem", color: "red" }}>Access Denied</div>;
    }

    return (
        <div
            className="admin-container"
            style={{
                display: "flex",
                minHeight: "80vh",
                border: "1px solid #ccc",
                borderRadius: "8px",
                overflow: "hidden",
            }}
        >
            <aside
                className="admin-sidebar"
                style={{
                    width: "200px",
                    padding: "1rem",
                    borderRight: "1px solid #ddddddff",
                }}
            >
                <h3 style={{ marginTop: 0 }}>Admin</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <button onClick={() => setActiveTab("overview")}>Overview</button>
                    <button onClick={() => setActiveTab("model")}>Model Control</button>
                    <button onClick={() => setActiveTab("data")}>Data</button>
                </div>
            </aside>

            <main style={{ flex: 1, padding: "2rem" }}>
                <h2 style={{ marginTop: 0 }}>{activeTab.toUpperCase()}</h2>

                {activeTab === "overview" && (
                    <div style={{ display: "flex", gap: "1rem" }}>
                        {overviewCards.map((c, i) => (
                            <div
                                key={i}
                                style={{
                                    padding: "1rem",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    minWidth: "150px",
                                }}
                            >
                                <div style={{ fontSize: "0.8rem" }}>{c.label}</div>
                                <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{c.value}</div>
                            </div>
                        ))}
                    </div>
                )}

                {activeTab === "model" && (
                    <table
                        className="admin-table"
                        style={{
                            width: "100%",
                            borderCollapse: "collapse",
                            marginTop: "1rem",
                        }}
                    >
                        <thead>
                            <tr style={{ background: "#eee", textAlign: "left" }}>
                                <th style={{ padding: "8px" }}>Name</th>
                                <th style={{ padding: "8px" }}>Version</th>
                                <th style={{ padding: "8px" }}>Status</th>
                                <th style={{ padding: "8px" }}>Accuracy</th>
                            </tr>
                        </thead>
                        <tbody>
                            {modelRows.map((r, i) => (
                                <tr key={i} style={{ borderBottom: "1px solid #eee" }}>
                                    <td style={{ padding: "8px" }}>{r.name}</td>
                                    <td style={{ padding: "8px" }}>{r.version}</td>
                                    <td style={{ padding: "8px" }}>{r.status}</td>
                                    <td style={{ padding: "8px" }}>{r.accuracy}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                {activeTab === "data" && (
                    <div
                        style={{
                            padding: "2rem",
                            border: "2px dashed #ccc",
                            textAlign: "center",
                        }}
                    >
                        <p>Upload Area Placeholder</p>
                        <button>Select Files</button>
                    </div>
                )}
            </main>
        </div>
    );
}
