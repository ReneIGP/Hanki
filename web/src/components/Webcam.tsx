// webcam doc: https://www.npmjs.com/package/react-webcam
// mediapipe doc: https://codepen.io/mediapipe-preview/pen/gOKBGPN

import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { useRef, useCallback, useEffect, useState } from "react";
import Webcam from "react-webcam";
import type { Point } from "../types/point";

interface WebCamProperties {
    onLandmarksDetected: (landmarks: Array<number>) => void;
    isActive?: boolean;
}

export function WebCam({ onLandmarksDetected, isActive = false }: WebCamProperties) {
    const webcamRef = useRef<Webcam | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const animationFrameRef = useRef<number | null>(null);

    const handLandmarker = useRef<any>(null);
    let lastVideoTime = useRef<number>(-1);

    const [isTracking, setIsTracking] = useState(false);
    const [isModelLoaded, setIsModelLoaded] = useState(false);
    const [error, setError] = useState<string>("");

    const VIDEO_WIDTH = 696;
    const VIDEO_HEIGHT = 696;

    // video constraints for webcam, will need to be changed to not be static so it works on diff devices
    const VideoConstraints = {
        width: VIDEO_WIDTH,
        height: VIDEO_HEIGHT,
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
            setError("Failed to load AI hand-tracking model. Please refresh the page.");
        }
    }, []);

    const drawHand = (landmarks: Array<Point>) => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#0000ff";
        landmarks.forEach((point) => {
            ctx.beginPath();
            ctx.arc(point.x * canvas.width, point.y * canvas.height, 6, 0, 2 * Math.PI);
            ctx.fill();
        });

        const connections = [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 4], // thumb
            [0, 5],
            [5, 6],
            [6, 7],
            [7, 8], // index
            [5, 9],
            [9, 10],
            [10, 11],
            [11, 12], // middle
            [9, 13],
            [13, 14],
            [14, 15],
            [15, 16], // ring
            [13, 17],
            [17, 18],
            [18, 19],
            [19, 20], // pinky
            [0, 17], // palm base
        ];

        ctx.strokeStyle = "#0000ff";
        ctx.lineWidth = 2;
        connections.forEach(([start, end]) => {
            ctx.beginPath();
            ctx.moveTo(landmarks[start].x * canvas.width, landmarks[start].y * canvas.height);
            ctx.lineTo(landmarks[end].x * canvas.width, landmarks[end].y * canvas.height);
            ctx.stroke();
        });
    };

    //detect one hand on the screen each video frame
    const detectHands = useCallback(() => {
        try {
            // check if everything is ready
            if (!handLandmarker.current || !webcamRef.current || !webcamRef.current.video) return;

            // set the camera output to this variable
            const video = webcamRef.current.video;

            // check whether we have frames to track
            if (!video || video.readyState !== video.HAVE_ENOUGH_DATA) {
                return;
            }

            // do not track the same frames twice or more by keeping track of last frame timestamp
            if (video.currentTime === lastVideoTime.current) {
                animationFrameRef.current = requestAnimationFrame(detectHands);
                return;
            }

            const startTimeMs = performance.now();
            lastVideoTime.current = video.currentTime;
            let results;

            try {
                results = handLandmarker.current.detectForVideo(video, startTimeMs);
            } catch (err: any) {
                console.error("HandLandmarker detectForVideo failed:", err);
                animationFrameRef.current = requestAnimationFrame(detectHands);
                return;
            }

            if (!results || results.landmarks.length === 0) {
                // clear the canvas if no hand is detected
                const canvas = canvasRef.current;
                const ctx = canvas?.getContext("2d");
                if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);

                animationFrameRef.current = requestAnimationFrame(detectHands);
                return;
            }

            const rawData = results.landmarks[0] as Array<Point>;

            // check if we have full 21 points for valid prediction;
            if (!rawData || rawData.length !== 21) {
                animationFrameRef.current = requestAnimationFrame(detectHands);
                return;
            }

            drawHand(rawData);

            const processed = rawData.flatMap((point: Point) => {
                return [point.x, point.y, point.z];
            });

            onLandmarksDetected(processed);
        } catch (err: any) {
            console.error("Unexpected error during hand detection:", err);
        }

        if (isTracking) {
            animationFrameRef.current = requestAnimationFrame(detectHands);
        }
    }, [isTracking, onLandmarksDetected]);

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
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, [isTracking, detectHands]);

    // mount the model loading
    useEffect(() => {
        createHandLandmarker();
    }, [createHandLandmarker]);

    return (
        <div
            className="relative bg-black rounded-lg overflow-hidden"
            style={{ width: `${VIDEO_WIDTH}px`, height: `${VIDEO_HEIGHT}px` }}
        >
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
                width={VIDEO_WIDTH}
                height={VIDEO_HEIGHT}
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    pointerEvents: "none",
                    // display: "none",
                }}
            />
        </div>
    );
}
