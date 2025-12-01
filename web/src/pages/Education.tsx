import { useCallback, useEffect, useState, useRef } from "react";
import { LearningStartScreen } from "../components/LearningStartScreen";
import { SignFlipCard } from "../components/SignFlipCard";
import { PredictionPanel } from "../components/PredictionPanel";
import apiClient from "../cfg/api";

// we constantly store the "current" landmarks from the webcam while it is working
// (so we can have predictions through whole stream if we want),
// but only
// make request through the socket when the user "signals" he is ready and made the sign
// i really don't understand why we would do it any other way as you are going to be making at least 
// 20-100 requests that will not actually contain anything useful in terms of a "prediction"
export function Education() {
    const allSigns = ["Closed", "Open"]; // later: will get the whole set from somewhere
    const [remainingSet, setRemainingSet] = useState<string[]>([...allSigns]);
    const [isLearning, setIsLearning] = useState(false);
    const [currentCard, setCurrentCard] = useState("");
    const [showWebcam, setShowWebcam] = useState(false);
    const [prediction, setPrediction] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const currentLandmarks = useRef(null);


    const handleLandmarksDetected = useCallback((landmarks: any) => {
        // try to store the current landmarks and error handling in case they are null
        // set to null and display error message if try to make a prediction with no hands
        if(!landmarks){
            currentLandmarks.current = null;
            return;
        }
        currentLandmarks.current = landmarks;
    }, []);

    const pickNextSign = useCallback(() => {

        setRemainingSet(prev => {

            // if remaining set is empty we have learned all
            if (prev.length === 0) {
                stopLearning();
                window.alert("You have learned the whole set! Good job!");
                return prev;
            }

            const nextSign = prev[prev.length - 1];
            setCurrentCard(nextSign);
            setShowWebcam(false);
            setPrediction("");

            setTimeout(() => {
                setShowWebcam(true);
            }, 3500);

            return prev;
        });

    }, []);


    const makePredictionRequest = useCallback(async () => {

        if (!currentLandmarks.current) {
            console.error('No landmarks available.');
            window.alert("Your hand is not in the camera frame or is not being recognized!");
            return;
        }

        if(isProcessing) {
            console.error('Already processing a request.');
            window.alert("Already processing a prediction!");
        }

        try {
            setIsProcessing(true);

            const response = await apiClient.post('api/models/predict/ ', {
                data: currentLandmarks.current
            }
            );

            console.log(response.data.prediction); // debug
            const predictionResult = response.data.prediction; // no idea why but prediction does not get updated so i use this local var instead
            setPrediction(predictionResult);

            // if correct sign, change progress and pop from allsigns and add to leanred set
            if (predictionResult === currentCard) {

                setRemainingSet(prev => {

                    const newRemaining = prev.slice(0, -1); // remove the last one
                    return newRemaining
                });
            }

            setTimeout(() => {
                pickNextSign();
            }, 1500);

        }
        catch (error: any) {
            console.error('Error getting prediction:', error);
            setPrediction('Error');
        }
        finally {
            setIsProcessing(false);
        }
    }, [isProcessing, currentCard, pickNextSign]);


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
    };

    // on spacebar press make the request
    useEffect(() => {
        const handleKeyPress = (event: any) => {
            if (event.code === 'Space' && isLearning && showWebcam) {
                // prevent accidental scroll
                event.preventDefault();
                // make request
                makePredictionRequest();
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => {
            window.removeEventListener('keydown', handleKeyPress);
        };
    }, [isLearning, showWebcam, makePredictionRequest]);

    return (
        <div className="min-h-screen h-screen bg-neutral-900 text-green-400 p-6 font-sans flex flex-col overflow-hidden">
            <div className="max-w-[1400px] w-full mx-auto flex flex-col h-full">
                
                <h1 className="text-4xl mb-6 text-center text-green-400">
                    Let's Start Learning!
                </h1>

                {!isLearning ? (
                    <LearningStartScreen onStart={startLearning} />
                ) : (
                    <div className="w-full flex flex-row items-center justify-center gap-12 flex-1 max-h-[80vh]">
                        
                        {/* Flip Card */}
                        <SignFlipCard
                            sign={currentCard}
                            showWebcam={showWebcam}
                            isLearning={isLearning}
                            onLandmarksDetected={handleLandmarksDetected}
                        />

                        {/* Prediction Panel + Controls */}
                        <div className="flex flex-col gap-5 items-center">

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
                                className="px-6 py-3 text-base bg-red-500 text-white rounded-lg font-semibold transition-all duration-200 hover:bg-red-600 hover:-translate-y-0.5"
                            >
                                Stop Learning
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
