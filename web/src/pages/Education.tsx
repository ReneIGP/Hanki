import { useCallback, useEffect, useState, useRef } from "react";
import { LearningStartScreen } from "../components/LearningStartScreen";
import { SignFlipCard } from "../components/SignFlipCard";
import { PredictionPanel } from "../components/PredictionPanel";
import apiClient from "../cfg/api";

const images = import.meta.glob('../assets/ASL_Letters/*.jpg', { eager: true });

export function Education() {
    const allSigns = [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "I",
        "J",
        "K",
        "L",
        "M",
        "N",
        "O",
        "P",
        "Q",
        "R",
        "S",
        "T",
        "U",
        "V",
        "W",
        "X",
        "Y",
        "Z",
    ];
    const [remainingSet, setRemainingSet] = useState<string[]>([...allSigns]);
    const [isLearning, setIsLearning] = useState<boolean>(false);
    const [record, setRecord] = useState<boolean>(false);
    const [currentCard, setCurrentCard] = useState<string>("");
    const [showWebcam, setShowWebcam] = useState<boolean>(false);
    const [prediction, setPrediction] = useState<string>("");
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [landmarks, setLandmarks] = useState<number[][]>([]);
    const [isHintActive, setIsHintActive] = useState<boolean>(false);
    const [isHandDetected, setIsHandDetected] = useState<boolean>(false);
    const [modelLoaded, setModelLoaded] = useState<boolean>(true);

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
        setRemainingSet((prev) => {
            // if remaining set is empty we have learned all
            if (prev.length === 0) {
                stopLearning();
                window.alert("You have learned the whole set! Good job!");
                return prev;
            }

            setCurrentCard(prev[(Math.random() * prev.length) | 0]);
            setShowWebcam(false);
            setPrediction("");
            setIsHintActive(false);

            setTimeout(() => {
                setShowWebcam(true);
            }, 3500);

            return prev;
        });
    }, []);

    function upsampleFrames(frames: number[][], targetLength = 30): number[][] {
        if (frames.length === 0) return [];
        const result = [];
        let i = 0;
        while (result.length < targetLength) {
            result.push(frames[i % frames.length]);
            i++;
        }
        return result;
    }

    const makePredictionRequest = useCallback(async () => {
        if (isProcessing) {
            console.error("Already processing a request.");
            window.alert("Already processing a prediction!");
            return;
        }

        if (landmarks.length === 0) {
            setPrediction("Insufficient Data");
            return;
        }

        try {
            setIsProcessing(() => true);

            const framesToSend = upsampleFrames(landmarks, 30);
            console.log(framesToSend);

            const response = await apiClient.post("api/models/predict/ ", {
                data: framesToSend,
            });

            console.log(response.data.prediction);
            const predictionResult = response.data.prediction;
            setPrediction(predictionResult);

            if (predictionResult === currentCard) {
                setRemainingSet((prev) => {
                    const newRemaining = prev.slice(0, -1);
                    return newRemaining;
                });
                pickNextSign();
            }
        } catch (error: any) {
            console.error("Error getting prediction:", error);
            setPrediction("Error");
        } finally {
            setIsProcessing(false);
        }
    }, [isProcessing, currentCard, pickNextSign, landmarks]);

    // TODO: change this so it is an option for the user so he can reset only "alphabet" or "numbers" and start learning again instead of this
    const startLearning = () => {
        // reset all states to start over again
        setRemainingSet([...allSigns]);
        setCurrentCard(allSigns[allSigns.length - 1]);
        setIsLearning(true);
        setPrediction("");

        setTimeout(() => {
            setShowWebcam(true);
        }, 1500);
    };

    const stopLearning = () => {
        setIsLearning(false);
        setShowWebcam(false);
        setCurrentCard("");
        setPrediction("");
        setIsProcessing(false);
        setRemainingSet([...allSigns]);
        setRecord(false);
        setIsHandDetected(false);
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
            setPrediction("Insufficient Data");
        }
    }, [record]);

    // this stops recording if hand is lost while recording
    useEffect(() => {
        if (!isHandDetected && record) {
            setRecord(false);
            setPrediction("Hand lost. Recording stopped.");
        }
    }, [isHandDetected, record]);

    // checks for active model on mount
    useEffect(() => {
        const checkModelStatus = async () => {
            try {
                const response = await apiClient.get("api/models/status/");
                setModelLoaded(response.data.active_exists);
            } catch (error) {
                console.error("Could not verify model status:", error);
                setModelLoaded(false);
            }
        };
        checkModelStatus();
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
                                image={images[`../assets/ASL_Letters/${currentCard}.jpg`]?.default}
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

                                {/* DO NOT MOVE — User requested this stays here */}
                                <button
                                    onClick={stopLearning}
                                    className="px-6 py-3 text-base bg-red-500 text-white rounded-lg font-semibold transition-all duration-200 hover:bg-red-600 hover:-translate-y-0.5 cursor-pointer"
                                >
                                    Stop Learning
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
