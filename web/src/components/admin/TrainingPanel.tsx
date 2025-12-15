import React, { useState } from 'react';
import { trainModel } from '../../services/models';
import type { RetrainResult } from '../../types/retrainResult';

export default function TrainingPanel() {
	const [file, setFile] = useState<File | null>(null);
	const [epochs, setEpochs] = useState<number>(10);
	const [loading, setLoading] = useState(false);
	const [result, setResult] = useState<RetrainResult | null>(null);
	const [error, setError] = useState<string | null>(null);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!file) return setError('Please select a CSV file to train.');

		setLoading(true);
		setError(null);
		setResult(null);

		try {
			const resp = await trainModel(file, epochs);
			setResult(resp as RetrainResult);
		} catch (err: any) {
			setError(err?.message || 'Training request failed');
		} finally {
			setLoading(false);
		}
	};

	const reset = () => {
		setFile(null);
		setEpochs(10);
		setResult(null);
		setError(null);
	};

	return (
		<div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
			<h3 className="text-2xl font-bold text-gray-800 mb-6 text-center">Train New Model</h3>

			{!result ? (
				<form onSubmit={handleSubmit} className="space-y-6">
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Upload CSV</label>
						<input
							type="file"
							accept=".csv"
							onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						/>
					</div>

					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Epochs</label>
						<input
							type="number"
							min={1}
							max={100}
							value={epochs}
							onChange={(e) => setEpochs(parseInt(e.target.value || '10'))}
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						/>
					</div>

					{error && (
						<div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded">! {error}</div>
					)}

					<div className="flex gap-3">
						<button
							type="submit"
							disabled={loading || !file}
							className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
						>
							{loading ? 'Training…' : 'Start Training'}
						</button>

						<button
							type="button"
							onClick={reset}
							className="px-4 py-2 border rounded-md bg-gray-50 hover:bg-gray-100"
						>
							Reset
						</button>
					</div>
				</form>
			) : (
				<div className="text-center space-y-4">
					<div className="text-green-500 text-4xl">✓</div>
					<h3 className="text-xl font-semibold text-gray-800">Training Started</h3>
					<p className="text-gray-600">{result.message ?? 'Training job accepted.'}</p>
					<div className="grid grid-cols-2 gap-4 max-w-xs mx-auto">
						<div className="bg-white p-3 rounded-lg border">
							<div className="text-sm text-gray-600">Total Samples</div>
							<div className="text-lg font-semibold text-gray-800">{result.total_samples}</div>
						</div>
						<div className="bg-white p-3 rounded-lg border">
							<div className="text-sm text-gray-600">Epochs</div>
							<div className="text-lg font-semibold text-gray-800">{result.epochs}</div>
						</div>
					</div>
					<div className="flex justify-center gap-3">
						<button
							onClick={reset}
							className="bg-blue-600 text-white py-2 px-6 rounded-md hover:bg-blue-700 transition-colors"
						>
							Train Another
						</button>
					</div>
				</div>
			)}
		</div>
	);
}