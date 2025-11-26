// webcam doc: https://www.npmjs.com/package/react-webcam
// mediapipe doc: https://codepen.io/mediapipe-preview/pen/gOKBGPN

import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { useRef, useCallback, useEffect, useState } from "react";
import Webcam from "react-webcam";

let handLandmarker = undefined;

const VideoConstraints = {
    height: 600,
    width: 600,
    facingMode: "user"
};

// function to create the mediapipe instance of handlandmarker
async function createHandLandmarker() {
    const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm");

    handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 1,
    });
}
createHandLandmarker();

export function WebCam() {
    const webcamRef = useRef(null);
    const canvasRef = useRef(null);
    const [isTracking, setIsTracking] = useState(false);
    const animationFrameRef = useRef(null);

    const drawLandmarks = (landmarks, ctx) => {
        // Draw connections
        const connections = [
            [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
            [0, 5], [5, 6], [6, 7], [7, 8], // Index
            [0, 9], [9, 10], [10, 11], [11, 12], // Middle
            [0, 13], [13, 14], [14, 15], [15, 16], // Ring
            [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
            [5, 9], [9, 13], [13, 17] // Palm
        ];

        // Draw connections
        ctx.strokeStyle = "#00FF00";
        ctx.lineWidth = 2;
        connections.forEach(([start, end]) => {
            const startPoint = landmarks[start];
            const endPoint = landmarks[end];
            ctx.beginPath();
            ctx.moveTo(startPoint.x * 600, startPoint.y * 600);
            ctx.lineTo(endPoint.x * 600, endPoint.y * 600);
            ctx.stroke();
        });

        // Draw landmarks
        ctx.fillStyle = "#FF0000";
        landmarks.forEach((landmark) => {
            console.log(landmark);
            ctx.beginPath();
            ctx.arc(landmark.x * 600, landmark.y * 600, 5, 0, 2 * Math.PI);
            ctx.fill();
        });
    };

    const detectHands = useCallback(() => {
        if (!handLandmarker || !webcamRef.current || !canvasRef.current) {
            return;
        }

        const video = webcamRef.current.video;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");

        if (video.readyState === video.HAVE_ENOUGH_DATA) {
            const startTimeMs = performance.now();
            const results = handLandmarker.detectForVideo(video, startTimeMs);

            // Clear canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Draw landmarks if hand detected
            if (results.landmarks && results.landmarks.length > 0) {
                results.landmarks.forEach((landmarks) => {
                    drawLandmarks(landmarks, ctx);
                });
            }
        }

        if (isTracking) {
            animationFrameRef.current = requestAnimationFrame(detectHands);
        }
    }, [isTracking]);

    useEffect(() => {
        if (isTracking) {
            detectHands();
        }
        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [isTracking, detectHands]);

    const capture = useCallback(() => {
        if (!handLandmarker) {
            console.log("Wait! Still loading handlandmarker");
            return;
        }
        setIsTracking((prev) => !prev);
    }, []);

    return (
        <div style={{ position: "relative", display: "inline-block" }}>
            <Webcam
                audio={false}
                height={600}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                width={600}
                videoConstraints={VideoConstraints}
                style={{ position: "absolute", top: 0, left: 0 }}
            />
            <canvas
                ref={canvasRef}
                width={600}
                height={600}
                style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none" }}
            />
            <button
                onClick={capture}
                style={{
                    position: "absolute",
                    bottom: 20,
                    left: "50%",
                    transform: "translateX(-50%)",
                    padding: "10px 20px",
                    fontSize: "16px",
                    backgroundColor: isTracking ? "#ff4444" : "#4CAF50",
                    color: "white",
                    border: "none",
                    borderRadius: "5px",
                    cursor: "pointer",
                    zIndex: 10
                }}
            >
                {isTracking ? "Stop predictions" : "Enable predictions"}
            </button>
        </div>
    );
}
