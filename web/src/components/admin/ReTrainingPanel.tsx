import React, { useState, useEffect } from 'react';
import './Retraining.css';

interface Model {
  id: number;
  name: string;
}

interface RetrainResult {
  message: string;
  total_samples: number;
  epochs: number;
  new_classes: string[];
}

export default function Retraining() {
  const [models, setModels] = useState<Model[]>([]);
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [epochs, setEpochs] = useState(10);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RetrainResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('http://localhost:8000/api/models/')
      .then(res => res.json())
      .then(data => setModels(data.models || []))
      .catch(err => console.error("Failed to load models", err));
  }, []);

  const handleRetrain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModel || !file) return;

    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('epochs', epochs.toString());

    try {
      const response = await fetch(`http://localhost:8000/api/models/${selectedModel.id}/retrain/`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setResult(data);
      } else {
        setError(data.error || 'Retraining failed');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const resetView = () => {
    setSelectedModel(null);
    setResult(null);
    setFile(null);
    setError(null);
  };

  return (
    <div className="retraining-container">
      <h3 className="retraining-title">Retraining Center</h3>

      {!selectedModel ? (
        //model list
        <div className="models-grid">
          {models.length === 0 ? (
            <div className="empty-state">No models found.</div>
          ) : (
            models.map((model) => (
              <div key={model.id} className="model-card" onClick={() => setSelectedModel(model)}>
                <div className="model-label">ID: {model.id}</div>
                <div className="model-name">{model.name}</div>
                <div className="model-action">Click to Retrain →</div>
              </div>
            ))
          )}
        </div>
      ) : (
        //form
        <div className="retrain-form-container">
          <button className="back-button" onClick={resetView}>← Back to Models</button>

          <div className="form-card">
            <h4 className="form-title">Retrain: {selectedModel.name}</h4>

            {!result ? (
              <form onSubmit={handleRetrain}>
                <div className="form-group">
                  <label>Upload New CSV Data</label>
                  <input
                    type="file"
                    accept=".csv"
                    className="file-input"
                    onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                  />
                </div>

                <div className="form-group">
                  <label>Epochs</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={epochs}
                    onChange={(e) => setEpochs(parseInt(e.target.value))}
                    className="number-input"
                  />
                </div>

                {error && <div className="error-msg">! {error}</div>}

                <button type="submit" className="submit-btn" disabled={loading || !file}>
                  {loading ? "Processing..." : " Start Retraining"}
                </button>
              </form>
            ) : (
              // success
              <div className="success-view">
                <div className="success-icon">✓</div>
                <h3>Retraining Complete!</h3>
                <div className="stats-row">
                  <div className="stat-item">
                    <span className="stat-label">Total Samples</span>
                    <span className="stat-value">{result.total_samples}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Epochs</span>
                    <span className="stat-value">{result.epochs}</span>
                  </div>
                </div>
                <button className="submit-btn" onClick={resetView}>Done</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}