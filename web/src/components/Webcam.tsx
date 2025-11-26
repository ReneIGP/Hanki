// webcam doc: https://www.npmjs.com/package/react-webcam
// mediapipe doc: https://codepen.io/mediapipe-preview/pen/gOKBGPN

import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { useRef, useCallback, useEffect, useState } from "react";
import Webcam from "react-webcam";

export function WebCam() {
    const VideoConstraints = {
        width: 1280,
        height: 720,
        facingMode: "user",
        video: true
    };

    let results = useRef(undefined);
    const handLandmarker = useRef(undefined);
    const webcamRef = useRef(null);
    const canvasRef = useRef(null);
    // const [modelLoaded, setModelLoaded] = useState(false);
    const [isTracking, setIsTracking] = useState(false);
    const [error, setError] = useState("");
    const animationFrameRef = useRef(null);



    // function to create the mediapipe instance of handlandmarker
    const createHandLandmarker = useCallback(async () => {
        try {
            const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm");

            // set the ref to the loaded model and activate tag
            handLandmarker.current = await HandLandmarker.createFromOptions(vision, {
                baseOptions: {
                    modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                    delegate: "GPU"
                },
                runningMode: "VIDEO",
                numHands: 1,
            });
        }
        catch (err: any) {
            // catch any errors with loading the model
            const errMessage = "Internal Server Error. Failed to load MediaPipe model."
            setError(errMessage);
        }
    }, []);

    // capture video stream
    const capture = useCallback(() => {
        if (!handLandmarker.current) {
            console.log("Wait! Still loading handlandmarker");
            return;
        }
        setIsTracking((prev) => !prev);
    }, []);

    // function to detect the hand from the webcam
    const detectHands = useCallback(() => {

        // check if everything is ready
        if (!handLandmarker.current || !webcamRef.current || !canvasRef.current) {
            return;
        }

        // set the camera output to this variable
        const video = webcamRef.current.video;

        // check video is playing and start detecting
        let lastVideoTime = -1;
        if (video.readyState === video.HAVE_ENOUGH_DATA && lastVideoTime !== video.currentTime) {
            let startTimeMs = performance.now();
            lastVideoTime = video.currentTime
            results.current = handLandmarker.current.detectForVideo(video, startTimeMs);

            // log landmarks if hand is detected
            if (results.current.landmarks) {
                for (const landmarks of results.current.landmarks) {
                    console.log(landmarks)
                }
            }
        }

        if (isTracking) {
            animationFrameRef.current = requestAnimationFrame(detectHands);
        }
    }, [isTracking]);

    // do we want to show users the hand tracking even? i dont think so
    /*const drawLandmarks = (landmarks, ctx) => {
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
    */

    // mount tracking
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

    // mount the model loading
    useEffect(() => {
        createHandLandmarker();
    }, [createHandLandmarker]);


    return (
        <div style={{ position: "relative", width: "800px", height: "600px" }}>
            {error && (
                <div style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    backgroundColor: "rgba(255, 0, 0, 0.9)",
                    color: "white",
                    padding: "20px",
                    borderRadius: "10px",
                    zIndex: 20,
                    textAlign: "center",
                    maxWidth: "600px"
                }}>
                    <strong>Error:</strong> {error}
                </div>
            )}
            <Webcam
                audio={false}
                height={600}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                width={800}
                videoConstraints={VideoConstraints}
                style={{ position: "absolute", top: 0, left: 0 }}
            />
            {/* Bounding box overlay */}
            <div
                style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    width: "400px",
                    height: "400px",
                    border: "3px solid #00FF00",
                    borderRadius: "10px",
                    pointerEvents: "none",
                    boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.5)"
                }}
            >
                <div style={{
                    position: "absolute",
                    top: "-30px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    color: "#00FF00",
                    fontSize: "16px",
                    fontWeight: "bold",
                    backgroundColor: "rgba(0, 0, 0, 0.7)",
                    padding: "5px 15px",
                    borderRadius: "5px"
                }}>
                    Place hand here
                </div>
            </div>
            <canvas
                ref={canvasRef}
                width={800}
                height={600}
                style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none", display: "none" }}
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
