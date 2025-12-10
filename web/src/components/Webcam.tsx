// webcam doc: https://www.npmjs.com/package/react-webcam
// mediapipe doc: https://codepen.io/mediapipe-preview/pen/gOKBGPN

import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { useRef, useCallback, useEffect, useState } from "react";
import Webcam from "react-webcam";
import type { Point } from "../types/point";

interface WebCamProperties {
  onLandmarksDetected: (
    landmarks: Array<number>
  ) => void;
  isActive?: boolean;
  drawLandmarks?: boolean;
}

export function WebCam({
  onLandmarksDetected,
  isActive = false,
  drawLandmarks = false,
}: WebCamProperties) {
  const webcamRef = useRef<Webcam | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const handLandmarker = useRef<any>(null);
  let lastVideoTime = useRef<number>(-1);

  const [isTracking, setIsTracking] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [error, setError] = useState<string>("");

  // video constraints for webcam, will need to be changed to not be static so it works on diff devices
  const VideoConstraints = {
    width: 1000,
    height: 1000,
    facingMode: "user",
    video: true,
  };

  /* 
        function to load the MediaPipe Handlandmarker from Cloud Storage of the latest mode
        use CDN injected in the initial html file to load it quickly
        creates an instance that runs on Webcam video stream at all times
    */
  const createHandLandmarker = useCallback(async () => {
    try {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
      );

      // set the ref to the loaded model and activate some base options
      // all options are the same to the ones our model was trained on (default values)
      handLandmarker.current = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numHands: 1,
      });

      setIsModelLoaded(true);
    } catch (err: any) {
      console.error("Failed to load MediaPipe model: ", err);
      setError(
        "Failed to load AI hand-tracking model. Please refresh the page."
      );
    }
  }, []);

  /* Draw landmarks on canvas with proper coordinate mapping */
  const drawLandmarksOnCanvas = useCallback((landmarks: Array<Point>) => {
    if (!canvasRef.current || !webcamRef.current?.video) return;

    const canvas = canvasRef.current;
    const video = webcamRef.current.video;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Get the actual video dimensions
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    
    // Get the displayed canvas dimensions
    const displayWidth = canvas.offsetWidth;
    const displayHeight = canvas.offsetHeight;

    if (!videoWidth || !videoHeight || !displayWidth || !displayHeight) return;

    // Set canvas internal resolution to match display size for crisp rendering
    if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
      canvas.width = displayWidth;
      canvas.height = displayHeight;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Calculate scaling factors from normalized coordinates (0-1) to canvas pixels
    // Landmarks are in normalized coordinates relative to the video frame
    const scaleX = displayWidth;
    const scaleY = displayHeight;

    // Hand landmark connections (MediaPipe hand model)
    const connections = [
      // Thumb
      [0, 1], [1, 2], [2, 3], [3, 4],
      // Index finger
      [0, 5], [5, 6], [6, 7], [7, 8],
      // Middle finger
      [0, 9], [9, 10], [10, 11], [11, 12],
      // Ring finger
      [0, 13], [13, 14], [14, 15], [15, 16],
      // Pinky
      [0, 17], [17, 18], [18, 19], [19, 20],
      // Palm
      [5, 9], [9, 13], [13, 17]
    ];

    // Draw connections
    ctx.strokeStyle = "#00FF00";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";

    connections.forEach(([start, end]) => {
      const a = landmarks[start];
      const b = landmarks[end];
      if (!a || !b) return;

      ctx.beginPath();
      ctx.moveTo(a.x * scaleX, a.y * scaleY);
      ctx.lineTo(b.x * scaleX, b.y * scaleY);
      ctx.stroke();
    });

    // Draw landmark points
    landmarks.forEach((lm, index) => {
      const x = lm.x * scaleX;
      const y = lm.y * scaleY;

      // Draw larger point for wrist (index 0)
      const radius = index === 0 ? 6 : 5;
      
      // Outer circle (white border)
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(x, y, radius + 1, 0, Math.PI * 2);
      ctx.fill();

      // Inner circle (red)
      ctx.fillStyle = "#FF0000";
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    });
  }, []);

  //detect one hand on the screen each video frame
  const detectHands = useCallback(() => {
    try {
      // check if everything is ready
      if (!handLandmarker.current) {
        if (isTracking) animationFrameRef.current = requestAnimationFrame(detectHands);
        return;
      }

      // set the camera output to this variable
      const video = webcamRef.current?.video;

      // check whether we have frames to track
      if (!video || video.readyState !== video.HAVE_ENOUGH_DATA) {
        if (isTracking) animationFrameRef.current = requestAnimationFrame(detectHands);
        return;
      }

      // do not track the same frames twice or more by keeping track of last frame timestamp
      if (video.currentTime === lastVideoTime.current) {
        if (isTracking) animationFrameRef.current = requestAnimationFrame(detectHands);
        return;
      }

      const startTimeMs = performance.now();
      lastVideoTime.current = video.currentTime;
      let results;

      try {
        results = handLandmarker.current.detectForVideo(video, startTimeMs);
      } catch (err: any) {
        console.error("HandLandmarker detectForVideo failed:", err);
        if (isTracking) animationFrameRef.current = requestAnimationFrame(detectHands);
        return;
      }

      if (!results || results.landmarks.length === 0) {
        // Clear canvas when no hand is detected
        if (drawLandmarks && canvasRef.current) {
          const ctx = canvasRef.current.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          }
        }
        if (isTracking) animationFrameRef.current = requestAnimationFrame(detectHands);
        return;
      }

      const rawData = results.landmarks[0] as Array<Point>;

      // check if we have full 21 points for valid prediction;
      if (!rawData || rawData.length !== 21) {
        // Clear canvas when invalid hand data
        if (drawLandmarks && canvasRef.current) {
          const ctx = canvasRef.current.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          }
        }
        if (isTracking) animationFrameRef.current = requestAnimationFrame(detectHands);
        return;
      }

      // Draw landmarks if enabled
      if (drawLandmarks) {
        drawLandmarksOnCanvas(rawData);
      }

      const processed = rawData.flatMap((point: Point) => {
        return [point.x, point.y, point.z];
      })

      onLandmarksDetected(processed);

      if (isTracking) {
        animationFrameRef.current = requestAnimationFrame(detectHands);
      }
    } catch (err: any) {
      console.error("Unexpected error during hand detection:", err);
      if (isTracking) {
        animationFrameRef.current = requestAnimationFrame(detectHands);
      }
    }
  }, [isTracking, onLandmarksDetected, drawLandmarks, drawLandmarksOnCanvas]);

  // sync tracking of the hand to only be when the webcam is active
  useEffect(() => {
    if (isActive && !isTracking && isModelLoaded) {
      setIsTracking(true);
    } else if (!isActive && isTracking) {
      setIsTracking(false);
    }
  }, [isActive, isModelLoaded, isTracking]);

  // start/stop animation loop to avoid pointless execution
  useEffect(() => {
    if (isTracking) {
      animationFrameRef.current = requestAnimationFrame(detectHands);
    } else if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    return () => {
      if (animationFrameRef.current)
        cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isTracking, detectHands]);

  // mount the model loading
  useEffect(() => {
    createHandLandmarker();
  }, [createHandLandmarker]);

  return (
    <div className="relative w-[800px] h-[600px] bg-black rounded-lg overflow-hidden">
      {/* Display model loading / error */}
      {!isModelLoaded && !error && (
        <div className="absolute inset-0 bg-black/80 text-white flex items-center justify-center text-lg">
          Loading hand tracking model...
        </div>
      )}

      {error && (
        <div className="absolute inset-0 bg-red-700/90 text-white p-4 rounded-lg z-20 flex items-center justify-center text-center">
          {error}
        </div>
      )}

      <Webcam
        audio={false}
        ref={webcamRef}
        height={1000}
        width={1000}
        videoConstraints={VideoConstraints}
        onUserMediaError={() =>
          setError("Failed to access webcam. Please enable camera permissions.")
        }
        style={{ position: "absolute", top: 0, left: 0 }}
      />

      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          display: drawLandmarks ? "block" : "none",
        }}
      />
    </div>
  );
}