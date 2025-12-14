import { useState, useCallback, useEffect, useRef } from 'react';
import { WebCam } from '../Webcam';
import { SEQ_LEN, NUM_LANDMARKS, NUM_PAIRS, FEATURES_PER_PAIR, FEATURES_PER_FRAME, extractLandmarkVectors, processSequence } from '../../lib/landmarkProcessing';
import { exportToCSV as exportDataToCSV } from '../../lib/exportToCSV';

interface CollectedData {
  label: string;
  data: number[][];
  frameCount: number;
  timestamp: string;
}

interface DataCollectionProps {
  onDataCollected?: (data: CollectedData) => void;
}

type MessageType = 'info' | 'success' | 'error';

export default function DataCollection({ onDataCollected }: DataCollectionProps) {
  const [label, setLabel] = useState<string>('');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [frameCount, setFrameCount] = useState<number>(0);
  const [message, setMessage] = useState<string>('');
  const [messageType, setMessageType] = useState<MessageType>('info');
  const [showDiscardPrompt, setShowDiscardPrompt] = useState<boolean>(false);
  const [collectedCount, setCollectedCount] = useState<number>(0);
  const [handDetected, setHandDetected] = useState<boolean>(false);
  const [collectedData, setCollectedData] = useState<CollectedData[]>([]);
  
  const sequenceBufferRef = useRef<number[][]>([]);

  const handleLandmarksDetected = useCallback((landmarks: number[] | null) => {
    // Update hand detection status
    if (landmarks === null || landmarks.length !== 63) {
      setHandDetected(false);
      
      // If recording and hand is lost, stop recording and show error
      if (isRecording) {
        setIsRecording(false);
        sequenceBufferRef.current = [];
        setFrameCount(0);
        setMessage('Hand lost during recording! Recording stopped and discarded.');
        setMessageType('error');
      }
      return;
    }
    
    setHandDetected(true);
    
    if (!isRecording) {
      return;
    }
    
    // Extract pairwise distance vectors
    const vectors = extractLandmarkVectors(landmarks);
    
    if (vectors.length === FEATURES_PER_FRAME) {
      sequenceBufferRef.current.push(vectors);
      setFrameCount(sequenceBufferRef.current.length);
    }
  }, [isRecording]);

  const handleStartStopRecording = () => {
    if (!label.trim()) {
      setMessage('Please enter a label before recording.');
      setMessageType('error');
      return;
    }

    if (!handDetected) {
      setMessage('No hand detected! Please show your hand to the camera.');
      setMessageType('error');
      return;
    }

    if (!isRecording) {
      setIsRecording(true);
      sequenceBufferRef.current = [];
      setFrameCount(0);
      setMessage('Recording started. Make your sign and hold it!');
      setMessageType('info');
    } else {
      setIsRecording(false);
      setMessage('Recording stopped. Processing...');
      setMessageType('info');
      
      const originalLength = sequenceBufferRef.current.length;
      const processed = processSequence(sequenceBufferRef.current);
      
      if (processed.length === 0) {
        setMessage(`Too many frames (${originalLength}). Maximum is ${2 * SEQ_LEN}. Sequence discarded.`);
        setMessageType('error');
        sequenceBufferRef.current = [];
        setFrameCount(0);
        return;
      }

      if (originalLength < SEQ_LEN) {
        setMessage(`Interpolated sequence from ${originalLength} to ${SEQ_LEN} frames.`);
        setMessageType('info');
      } else if (originalLength > SEQ_LEN && originalLength <= 2 * SEQ_LEN) {
        setMessage(`Downsampled sequence from ${originalLength} to ${SEQ_LEN} frames.`);
        setMessageType('info');
      }

      if (processed.length === SEQ_LEN) {
        sequenceBufferRef.current = processed;
        setShowDiscardPrompt(true);
      }
    }
  };

  const handleSave = () => {
    const buffer = sequenceBufferRef.current;
    
    if (buffer.length !== SEQ_LEN) {
      setMessage(`Need ${SEQ_LEN} frames, currently have ${buffer.length}`);
      setMessageType('error');
      return;
    }

    const data: CollectedData = {
      label: label.trim(),
      data: buffer,
      frameCount: buffer.length,
      timestamp: new Date().toISOString()
    };

    if (onDataCollected) {
      onDataCollected(data);
    }

    setCollectedData(prev => [...prev, data]);
    setMessage(`✓ Saved sequence for label: ${label}`);
    setMessageType('success');
    setCollectedCount(prev => prev + 1);
    sequenceBufferRef.current = [];
    setFrameCount(0);
    setShowDiscardPrompt(false);
  };

  const handleDiscard = () => {
    sequenceBufferRef.current = [];
    setFrameCount(0);
    setShowDiscardPrompt(false);
    setMessage('Sequence discarded.');
    setMessageType('info');
  };

  const handleReset = () => {
    setLabel('');
    sequenceBufferRef.current = [];
    setFrameCount(0);
    setIsRecording(false);
    setMessage('');
    setCollectedCount(0);
    setShowDiscardPrompt(false);
  };

  const handleExportToCSV = () => {
    if (collectedData.length === 0) {
      setMessage('No data to export. Collect some samples first.');
      setMessageType('error');
      return;
    }

    exportDataToCSV(collectedData);
    setMessage(`✓ Exported ${collectedData.length} samples to CSV (${SEQ_LEN} frames × ${FEATURES_PER_FRAME} features per sample)`);
    setMessageType('success');
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !showDiscardPrompt) {
        event.preventDefault();
        handleStartStopRecording();
      } else if (event.code === 'KeyD' && showDiscardPrompt) {
        event.preventDefault();
        handleDiscard();
      } else if (event.code === 'KeyS' && showDiscardPrompt) {
        event.preventDefault();
        handleSave();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [label, isRecording, showDiscardPrompt, handDetected]);

  const getMessageClasses = (): string => {
    const baseClasses = 'p-4 mb-4 rounded border';
    if (messageType === 'error') return `${baseClasses} bg-red-50 border-red-500 text-red-900`;
    if (messageType === 'success') return `${baseClasses} bg-green-50 border-green-500 text-green-900`;
    return `${baseClasses} bg-blue-50 border-blue-500 text-blue-900`;
  };

  return (
    <div className="p-8">
      <h2 className="text-3xl font-bold mb-6">Data Collection</h2>
      
      <div className="mb-4">
        <label className="block mb-2 font-bold">
          Sign Label:
        </label>
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Enter the sign name (e.g., A, B, Hello)"
          disabled={isRecording}
          className="p-2 w-80 border border-gray-300 rounded disabled:bg-gray-100 disabled:cursor-not-allowed"
        />
      </div>

      <div className="mb-4">
        <div className={`p-4 rounded border-2 mb-4 ${
          isRecording 
            ? 'bg-red-50 border-red-500' 
            : 'bg-green-50 border-green-500'
        }`}>
          <strong>Status:</strong> Label: {label || '(none)'} | 
          Samples Collected: {collectedCount} | 
          Frames: {frameCount}/{SEQ_LEN} | 
          {isRecording ? ' 🔴 RECORDING' : ' ⚪ READY'}
          {handDetected ? ' | ✓ Hand Detected' : ' | ✗ No Hand'}
        </div>

        <div className="flex gap-4 mb-4">
          <button
            onClick={handleStartStopRecording}
            disabled={!label.trim() && !isRecording}
            className={`px-6 py-3 text-white rounded font-bold ${
              isRecording 
                ? 'bg-red-500 hover:bg-red-600' 
                : 'bg-green-500 hover:bg-green-600'
            } disabled:bg-gray-400 disabled:cursor-not-allowed`}
          >
            {isRecording ? 'Stop Recording (SPACE)' : 'Start Recording (SPACE)'}
          </button>

          <button
            onClick={handleReset}
            className="px-6 py-3 bg-gray-600 text-white rounded hover:bg-gray-700"
          >
            Reset
          </button>

          <button
            onClick={handleExportToCSV}
            disabled={collectedCount === 0}
            className="px-6 py-3 bg-blue-500 text-white rounded font-bold hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            Export to CSV ({collectedCount})
          </button>
        </div>
      </div>

      {message && (
        <div className={getMessageClasses()}>
          {message}
        </div>
      )}

      {showDiscardPrompt && (
        <div className="p-6 mb-4 bg-orange-50 border-2 border-orange-500 rounded">
          <p className="mt-0 font-bold">
            Sequence captured! ({SEQ_LEN} frames with {FEATURES_PER_FRAME} features each)
          </p>
          <div className="flex gap-4">
            <button
              onClick={handleSave}
              className="px-6 py-3 bg-green-500 text-white rounded font-bold hover:bg-green-600"
            >
              Save Sequence (S)
            </button>
            <button
              onClick={handleDiscard}
              className="px-6 py-3 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Discard (D)
            </button>
          </div>
        </div>
      )}

      <div className="mt-8">
        <WebCam 
          onLandmarksDetected={handleLandmarksDetected}
          isActive={true}
        />
      </div>

      <div className="mt-4 p-4 bg-gray-100 rounded text-sm">
        <strong>Instructions:</strong>
        <ol className="mb-0">
          <li>Enter a label for the sign you want to collect</li>
          <li>Make sure your hand is visible (check "Hand Detected" status)</li>
          <li>Press SPACE (or click button) to start recording</li>
          <li>Make the sign and hold it steady for about 1 second</li>
          <li>Press SPACE again to stop recording</li>
          <li>Press S to Save or D to Discard the sequence</li>
          <li>Repeat to collect multiple samples of the same sign</li>
          <li>Export to CSV when done - format matches Python training script</li>
        </ol>
      </div>
    </div>
  );
}