import { useState, useCallback, useEffect, useRef } from 'react';
import { WebCam } from '../Webcam';

interface DataCollectionProps {
  onDataCollected?: (data: any) => void;
}

export default function DataCollection({ onDataCollected }: DataCollectionProps) {
  const [label, setLabel] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [frameCount, setFrameCount] = useState(0);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'info' | 'success' | 'error'>('info');
  const [showDiscardPrompt, setShowDiscardPrompt] = useState(false);
  const [collectedCount, setCollectedCount] = useState(0);
  const [handDetected, setHandDetected] = useState(false);
  const [collectedData, setCollectedData] = useState<any[]>([]);
  
  const SEQ_LEN = 30;
  const NUM_LANDMARKS = 21;
  const NUM_PAIRS = (NUM_LANDMARKS * (NUM_LANDMARKS - 1)) / 2; // 210 pairs
  const FEATURES_PER_PAIR = 3; // dx, dy, dz
  const FEATURES_PER_FRAME = NUM_PAIRS * FEATURES_PER_PAIR; // 630 features per frame
  
  const sequenceBufferRef = useRef<number[][]>([]);
  const isRecordingRef = useRef(false);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  // Extract landmark vectors with pairwise distances (matching Python implementation)
  const extractLandmarkVectors = useCallback((landmarks: number[]): number[] => {
    if (landmarks.length !== 63) return [];

    // Convert flat array back to coordinate objects
    const coords: Array<{x: number, y: number, z: number}> = [];
    for (let i = 0; i < NUM_LANDMARKS; i++) {
      coords.push({
        x: landmarks[i * 3],
        y: landmarks[i * 3 + 1],
        z: landmarks[i * 3 + 2]
      });
    }

    // Calculate hand width (distance between landmarks 5 and 17)
    const p1 = coords[5];
    const p2 = coords[17];
    const handWidth = Math.sqrt(
      Math.pow(p2.x - p1.x, 2) +
      Math.pow(p2.y - p1.y, 2) +
      Math.pow(p2.z - p1.z, 2)
    );

    // Avoid division by zero
    if (handWidth === 0) return [];

    const vectors: number[] = [];

    // Calculate pairwise distances between all landmarks
    for (let i = 0; i < NUM_LANDMARKS; i++) {
      const xi = coords[i].x;
      const yi = coords[i].y;
      const zi = coords[i].z;

      for (let j = i + 1; j < NUM_LANDMARKS; j++) {
        const xj = coords[j].x;
        const yj = coords[j].y;
        const zj = coords[j].z;

        // Calculate normalized differences
        const dx = (xj - xi) / handWidth;
        const dy = (yj - yi) / handWidth;
        const dz = (zj - zi) / handWidth;

        vectors.push(dx, dy, dz);
      }
    }

    return vectors;
  }, []);

  const handleLandmarksDetected = useCallback((landmarks: number[]) => {
    setHandDetected(true);
    
    if (!isRecordingRef.current || landmarks.length !== 63) {
      return;
    }
    
    // Extract pairwise distance vectors
    const vectors = extractLandmarkVectors(landmarks);
    
    if (vectors.length === FEATURES_PER_FRAME) {
      sequenceBufferRef.current.push(vectors);
      setFrameCount(sequenceBufferRef.current.length);
    }
  }, [extractLandmarkVectors]);

  const processSequence = (buffer: number[][]) => {
    const bufferLen = buffer.length;

    if (bufferLen === 0) {
      return [];
    }

    if (bufferLen < SEQ_LEN) {
      const interpolated = interpolateSequence(buffer, SEQ_LEN);
      setMessage(`Interpolated sequence from ${bufferLen} to ${SEQ_LEN} frames.`);
      setMessageType('info');
      return interpolated;
    }

    if (bufferLen > SEQ_LEN && bufferLen <= 2 * SEQ_LEN) {
      const step = bufferLen / SEQ_LEN;
      const downsampled = [];
      for (let i = 0; i < SEQ_LEN; i++) {
        const index = Math.floor(i * step);
        downsampled.push(buffer[index]);
      }
      setMessage(`Downsampled sequence from ${bufferLen} to ${SEQ_LEN} frames.`);
      setMessageType('info');
      return downsampled;
    }

    if (bufferLen > 2 * SEQ_LEN) {
      setMessage(`Too many frames (${bufferLen}). Maximum is ${2 * SEQ_LEN}. Sequence discarded.`);
      setMessageType('error');
      return [];
    }

    return buffer;
  };

  const interpolateSequence = (sequence: number[][], targetLen: number) => {
    const currentLen = sequence.length;
    if (currentLen === targetLen) return sequence;

    const interpolated = [];
    for (let i = 0; i < targetLen; i++) {
      const pos = (i * (currentLen - 1)) / (targetLen - 1);
      const lowerIndex = Math.floor(pos);
      const upperIndex = Math.min(Math.ceil(pos), currentLen - 1);
      const weight = pos - lowerIndex;

      const lowerFrame = sequence[lowerIndex];
      const upperFrame = sequence[upperIndex];

      const interpolatedFrame = lowerFrame.map((val, idx) => 
        (1 - weight) * val + weight * upperFrame[idx]
      );

      interpolated.push(interpolatedFrame);
    }

    return interpolated;
  };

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
      
      const processed = processSequence(sequenceBufferRef.current);
      
      if (processed.length === 0) {
        sequenceBufferRef.current = [];
        setFrameCount(0);
        return;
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

    const data = {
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

  const exportToCSV = () => {
    if (collectedData.length === 0) {
      setMessage('No data to export. Collect some samples first.');
      setMessageType('error');
      return;
    }

    // Generate CSV header matching Python format
    const header: string[] = [];
    
    // Generate column names for each frame and each pair
    for (let frame = 0; frame < SEQ_LEN; frame++) {
      for (let i = 0; i < NUM_LANDMARKS; i++) {
        for (let j = i + 1; j < NUM_LANDMARKS; j++) {
          header.push(`frame${frame}_dx_${i}_${j}`);
          header.push(`frame${frame}_dy_${i}_${j}`);
          header.push(`frame${frame}_dz_${i}_${j}`);
        }
      }
    }
    
    // Add label column at the end
    header.push('label');
    
    // Generate CSV rows
    const rows = collectedData.map(item => {
      // Flatten the sequence buffer (30 frames × 630 features = 18,900 values)
      const flattened: number[] = [];
      for (const frame of item.data) {
        flattened.push(...frame);
      }
      
      // Add label at the end
      return [...flattened, item.label].join(',');
    });

    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `landmarks_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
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

  return (
    <div style={{ padding: '2rem' }}>
      <h2>Data Collection</h2>
      
      <div style={{ marginBottom: '1rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
          Sign Label:
        </label>
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Enter the sign name (e.g., A, B, Hello)"
          disabled={isRecording}
          style={{
            padding: '0.5rem',
            width: '300px',
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}
        />
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <div style={{
          padding: '1rem',
          background: isRecording ? '#ffebee' : '#e8f5e9',
          border: `2px solid ${isRecording ? '#f44336' : '#4CAF50'}`,
          borderRadius: '4px',
          marginBottom: '1rem'
        }}>
          <strong>Status:</strong> Label: {label || '(none)'} | 
          Samples Collected: {collectedCount} | 
          Frames: {frameCount}/{SEQ_LEN} | 
          {isRecording ? ' 🔴 RECORDING' : ' ⚪ READY'}
          {handDetected ? ' | ✓ Hand Detected' : ' | ✗ No Hand'}
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <button
            onClick={handleStartStopRecording}
            disabled={!label.trim() && !isRecording}
            style={{
              padding: '0.75rem 1.5rem',
              background: isRecording ? '#f44336' : '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: label.trim() || isRecording ? 'pointer' : 'not-allowed',
              fontWeight: 'bold'
            }}
          >
            {isRecording ? 'Stop Recording (SPACE)' : 'Start Recording (SPACE)'}
          </button>

          <button
            onClick={handleReset}
            style={{
              padding: '0.75rem 1.5rem',
              background: '#666',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Reset
          </button>

          <button
            onClick={exportToCSV}
            disabled={collectedCount === 0}
            style={{
              padding: '0.75rem 1.5rem',
              background: collectedCount === 0 ? '#ccc' : '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: collectedCount === 0 ? 'not-allowed' : 'pointer',
              fontWeight: 'bold'
            }}
          >
            Export to CSV ({collectedCount})
          </button>
        </div>
      </div>

      {message && (
        <div style={{
          padding: '1rem',
          marginBottom: '1rem',
          background: messageType === 'error' ? '#ffebee' : 
                     messageType === 'success' ? '#e8f5e9' : '#e3f2fd',
          border: `1px solid ${messageType === 'error' ? '#f44336' : 
                               messageType === 'success' ? '#4CAF50' : '#2196F3'}`,
          borderRadius: '4px',
          color: '#000'
        }}>
          {message}
        </div>
      )}

      {showDiscardPrompt && (
        <div style={{
          padding: '1.5rem',
          marginBottom: '1rem',
          background: '#fff3e0',
          border: '2px solid #ff9800',
          borderRadius: '4px'
        }}>
          <p style={{ marginTop: 0, fontWeight: 'bold' }}>
            Sequence captured! ({SEQ_LEN} frames with {FEATURES_PER_FRAME} features each)
          </p>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={handleSave}
              style={{
                padding: '0.75rem 1.5rem',
                background: '#4CAF50',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              Save Sequence (S)
            </button>
            <button
              onClick={handleDiscard}
              style={{
                padding: '0.75rem 1.5rem',
                background: '#f44336',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Discard (D)
            </button>
          </div>
        </div>
      )}

      <div style={{ marginTop: '2rem' }}>
        <WebCam 
          onLandmarksDetected={handleLandmarksDetected}
          isActive={true}
          drawLandmarks={true}
        />
      </div>

      <div style={{
        marginTop: '1rem',
        padding: '1rem',
        background: '#f5f5f5',
        borderRadius: '4px',
        fontSize: '0.9rem'
      }}>
        <strong>Instructions:</strong>
        <ol style={{ marginBottom: 0 }}>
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