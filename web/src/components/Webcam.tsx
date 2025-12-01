// webcam doc: https://www.npmjs.com/package/react-webcam
// mediapipe doc: https://codepen.io/mediapipe-preview/pen/gOKBGPN

import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { useRef, useCallback, useEffect, useState } from "react";
import Webcam from "react-webcam";

interface WebCamProperties {
    onLandmarksDetected?: (landmarks: Array<{ x: number, y: number, z: number }> | null) => void;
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


    // video constraints for webcam, will need to be changed to not be static so it works on diff devices
    const VideoConstraints = {
        width: 1000,
        height: 1000,
        facingMode: "user",
        video: true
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
                    modelAssetPath: 
                        `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                    delegate: "GPU"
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
    

    /*
        detect one hand on the screen each video frame
    */
    const detectHands = useCallback(() => {
        try{
        // check if everything is ready
         if (!handLandmarker.current) return;
            if (!webcamRef.current || !webcamRef.current.video) return;

        // set the camera output to this variable
        const video = webcamRef.current.video;

        // check whether we have frames to track
        if (!video || video.readyState !== video.HAVE_ENOUGH_DATA) {
            if (onLandmarksDetected) onLandmarksDetected(null);
                return;
        }

        // do not track the same frames twice or more by keeping track of last frame timestamp
        if (video.currentTime === lastVideoTime.current) {
                animationFrameRef.current = requestAnimationFrame(detectHands);
                return;
            }

            const startTimeMs = performance.now();
            lastVideoTime.current = video.currentTime
            let results;

            try{
                 results = handLandmarker.current.detectForVideo(video, startTimeMs);
            } catch (err: any){
                console.error("HandLandmarker detectForVideo failed:", err);
                if (onLandmarksDetected) onLandmarksDetected(null);
                animationFrameRef.current = requestAnimationFrame(detectHands);
                return;
            }

            if (!results || results.landmarks.length === 0) {
                if (onLandmarksDetected) onLandmarksDetected(null);
                animationFrameRef.current = requestAnimationFrame(detectHands);
                return;
            }

            const rawData = results.landmarks[0];

            // check if we have full 21 points for valid prediction;
            if(!rawData || rawData.length !== 21){
                if (onLandmarksDetected) onLandmarksDetected(null);
                animationFrameRef.current = requestAnimationFrame(detectHands);
                return;
            }

            // format to correct structure, if passed all checks, i know its not good to have any as type but
            // I do not know what else to put it as
            const formattedLandmarks = rawData.map((landmark: any) => ({
                    x: Number(landmark.x),
                    y: Number(landmark.y),
                    z: Number(landmark.z)
                }));

                // call the callback xdd
                if (onLandmarksDetected) {onLandmarksDetected(formattedLandmarks);}
            
            } catch (err: any) {
                console.error("Unexpected error during hand detection:", err);
                if (onLandmarksDetected) onLandmarksDetected(null);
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
        if(isTracking){
            animationFrameRef.current = requestAnimationFrame(detectHands);
        }
        else if(animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
            if(onLandmarksDetected) onLandmarksDetected(null);
        }

        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        }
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
                width={800}
                height={600}
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    pointerEvents: "none",
                    display: "none"
                }}
            />
        </div>
    );
}