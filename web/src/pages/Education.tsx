import { useCallback, useEffect, useState, useRef } from "react";
import { LearningStartScreen } from "../components/LearningStartScreen";
import { SignFlipCard } from "../components/SignFlipCard";
import { PredictionPanel } from "../components/PredictionPanel";
import apiClient from "../cfg/api";

export function Education() {
    const [allSigns, setAllSigns] = useState<string[] | null>(null);
    const [isLearning, setIsLearning] = useState<boolean>(false);
    const [record, setRecord] = useState<boolean>(false);
    const [currentCard, setCurrentCard] = useState<string>("");
    const [showWebcam, setShowWebcam] = useState<boolean>(false);
    const [prediction, setPrediction] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [landmarks, setLandmarks] = useState<number[][]>([]);
    const [isHintActive, setIsHintActive] = useState<boolean>(false);
    const [isHandDetected, setIsHandDetected] = useState<boolean>(false);
    const [modelLoaded, setModelLoaded] = useState<boolean>(true);
    const [errMsg, setErrMsg] = useState<string | null>(null);

    const handleLandmarksDetected = useCallback((landmarks: any) => {
        setLandmarks((prevLandmarks) => {
            if (prevLandmarks.length >= 30) prevLandmarks.shift();
            prevLandmarks.push(landmarks);
            return [...prevLandmarks];
        });
    }, []);

    const handleHandDetected = useCallback((detected: boolean) => {
        setIsHandDetected(detected);
    }, []);

    const pickNextSign = useCallback(() => {
        
    }, []);

    const makePredictionRequest = useCallback(async () => {
        if (isProcessing) {
            return;
        }

        if (landmarks.length === 0) {
            setErrMsg("Insufficient Data");
            return;
        }

        try {
            setIsProcessing(true);

            const response = await apiClient.post("api/models/predict/ ", {
                data: landmarks,
                target: currentCard
            });

            const predictionResult = response.data.prediction;
            setPrediction(predictionResult);

            if (predictionResult === currentCard) {
                pickNextSign();
            }
        } catch (error: any) {
            setErrMsg("Error getting prediction.");
        } finally {
            setIsProcessing(false);
        }
    }, [isProcessing, currentCard, pickNextSign, landmarks]);

    const startLearning = () => {
        // reset all states to start over again
        pickNextSign();
        setIsLearning(true);
        setPrediction("");

        setTimeout(() => {
            setShowWebcam(true);
        }, 1500);
    };

    const showLetter = () => {
        setIsHintActive(true);
        setShowWebcam(false);
        setPrediction("Hint"); 
        
        // flip back to the webcam after 2 seconds (2000ms)
        setTimeout(() => {
            setShowWebcam(true);
            setPrediction(""); // reset prediction text
            setTimeout(() => { // added timeout so that the default is not shown when flipping
                setIsHintActive(false);
            }, 350);
        }, 2000);
    }

    // on spacebar press make the request
    useEffect(() => {
        const handleKeyPress = (event: any) => {
            if (event.code === "Space" && isLearning && showWebcam && isHandDetected) {
                // prevent accidental scroll
                event.preventDefault();
                setRecord((prev) => !prev);
            }
        };

        window.addEventListener("keydown", handleKeyPress);
        return () => window.removeEventListener("keydown", handleKeyPress);
    }, [isLearning, showWebcam, isHandDetected]);

    const prevRecordRef = useRef(record);

    useEffect(() => {
        if (record && !prevRecordRef.current) {
            setLandmarks([]);
            setPrediction("Recording...");
        }
        prevRecordRef.current = record;
        if (!record && landmarks.length >= 1) {
            makePredictionRequest();
        } else if (!record) {
            setErrMsg("Insufficient Data");
        }
    }, [record]);

    // this stops recording if hand is lost while recording
    useEffect(() => {
        if (!isHandDetected && record) {
            setRecord(false);
            setErrMsg("Hand lost. Recording stopped.");
        }
    }, [isHandDetected, record]);

    //load data & model
    useEffect(() => {
        apiClient
        .get("api/models/status/")
        .then((resp) => {
            if (resp.data.active_model_id != null) {
                setModelLoaded(true);
            } else {
                setModelLoaded(false);
            }
        })
        .catch(() => setErrMsg("Failed to load model."));

        apiClient
        .get("api/models/labels/")
        .then((resp) => setAllSigns(resp.data))
        .catch(() => setErrMsg("Failed to load labels."))

        apiClient
        .get("api/users/stats")
        .then((resp) => {
            console.log(resp.data)
        })
        .catch((err) => setErrMsg("Failed to load user stats."))
    }, []);

    return (
        <div className="min-h-screen h-screen font-sans flex flex-col">
            <div className="max-w-[1400px] w-full mx-auto flex flex-col h-full">
                {!isLearning ? (
                    <>
                        <h1 className="text-4xl text-center">Let's Start Learning!</h1>
                        <LearningStartScreen 
                            onStart={startLearning}
                            modelLoaded={modelLoaded}
                        />
                    </>
                ) : (
                    <>
                        <h2 className="text-2xl text-center mb-4">Current Letter: {currentCard} </h2>
                            <button 
                                className="px-15 py-3 text-base bg-green-900 text-white rounded-lg font-semibold transition-all duration-200 hover:bg-green-800 hover:-translate-y-0.5 cursor-pointer w-fit mx-auto block"
                                onClick={showLetter}
                            >
                                Hint
                            </button>
                        <div className="w-full flex flex-row items-center justify-center gap-12 flex-1 max-h-[80vh]">
                            {/* Flip Card */}
                            <SignFlipCard
                                sign={currentCard}
                                revealImage={isHintActive}
                                showWebcam={showWebcam}
                                isLearning={isLearning}
                                onLandmarksDetected={handleLandmarksDetected}
                                onHandDetected={handleHandDetected}
                            />

                            {/* Prediction Panel + Controls */}
                            <div className="flex flex-col gap-5 items-center">
                                {showWebcam && (
                                    <div className={`text-sm font-semibold ${isHandDetected ? 'text-green-600' : 'text-red-600'}`}>
                                        {isHandDetected ? '✓ Hand Detected' : '✗ No Hand Detected'} 
                                    </div>
                                )}
                                {/* Prediction Panel */}
                                {showWebcam && (
                                    <PredictionPanel
                                        prediction={prediction}
                                        currentCard={currentCard}
                                        isProcessing={isProcessing}
                                    />
                                )}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
