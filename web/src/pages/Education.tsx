import { useCallback, useEffect, useState, useRef } from "react";
import { WebCam } from "../components/Webcam";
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


    const handleLandmarksDetected = useCallback((landmarks) => {
        // store the current landmarks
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

        if (!currentLandmarks.current || isProcessing) {
            console.log('No landmarks available or already processing');
            return;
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
        const handleKeyPress = (event) => {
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
        <div style={{
            minHeight: "100vh",
            height: "100vh",
            backgroundColor: "#1a1a1a",
            color: "#00ff00",
            padding: "20px",
            fontFamily: "Arial, sans-serif",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden"
        }}>
            <div style={{
                maxWidth: "1400px",
                width: "100%",
                margin: "0 auto",
                display: "flex",
                flexDirection: "column",
                height: "100%"
            }}>
                <h1 style={{
                    fontSize: "36px",
                    marginBottom: "20px",
                    textAlign: "center",
                    color: "#4ade80"
                }}>
                    Let's Start Learning
                </h1>

                {!isLearning ? (
                    <div style={{
                        textAlign: "center",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        alignItems: "center",
                        flex: 1
                    }}>
                        <p style={{
                            fontSize: "18px",
                            lineHeight: "1.6",
                            marginBottom: "30px",
                            maxWidth: "600px",
                            color: "#9ca3af"
                        }}>
                            Welcome to the ASL learning experience. Click the button below to begin your practice session.
                            You'll be shown a sign to practice, then demonstrate it using your webcam and pressing space to check the 
                            prediction of our AI model.
                        </p>

                        <button
                            onClick={startLearning}
                            style={{
                                padding: "16px 32px",
                                fontSize: "18px",
                                backgroundColor: "#4ade80",
                                color: "#1a1a1a",
                                border: "none",
                                borderRadius: "8px",
                                cursor: "pointer",
                                fontWeight: "600",
                                transition: "all 0.2s ease"
                            }}
                            onMouseOver={(e) => {
                                e.currentTarget.style.backgroundColor = "#22c55e";
                                e.currentTarget.style.transform = "translateY(-2px)";
                            }}
                            onMouseOut={(e) => {
                                e.currentTarget.style.backgroundColor = "#4ade80";
                                e.currentTarget.style.transform = "translateY(0)";
                            }}
                        >
                            Start Learning
                        </button>
                    </div>
                ) : (
                    <div style={{
                        width: "100%",
                        display: "flex",
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "50px",
                        flex: 1,
                        maxHeight: "80vh"
                    }}>
                        <div style={{
                            perspective: "1000px",
                            width: "min(700px, 50vw)",
                            height: "min(525px, 60vh)",
                            flexShrink: 0
                        }}>
                            <div style={{
                                position: "relative",
                                width: "100%",
                                height: "100%",
                                transition: "transform 0.6s",
                                transformStyle: "preserve-3d",
                                transform: showWebcam ? "rotateY(180deg)" : "rotateY(0deg)"
                            }}>
                                <div style={{
                                    position: "absolute",
                                    width: "100%",
                                    height: "100%",
                                    backfaceVisibility: "hidden",
                                    backgroundColor: "#262626",
                                    border: "2px solid #4ade80",
                                    borderRadius: "12px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center"
                                }}>
                                    <div style={{ textAlign: "center" }}>
                                        <p style={{
                                            fontSize: "24px",
                                            marginBottom: "16px",
                                            color: "#9ca3af"
                                        }}>
                                            Practice this sign:
                                        </p>
                                        <h2 style={{
                                            fontSize: "64px",
                                            fontWeight: "bold",
                                            textTransform: "uppercase",
                                            color: "#4ade80"
                                        }}>
                                            {currentCard}
                                        </h2>
                                    </div>
                                </div>

                                <div style={{
                                    position: "absolute",
                                    width: "100%",
                                    height: "100%",
                                    backfaceVisibility: "hidden",
                                    transform: "rotateY(180deg)",
                                    backgroundColor: "#262626",
                                    border: "2px solid #4ade80",
                                    borderRadius: "12px",
                                    overflow: "hidden",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center"
                                }}>
                                    <div style={{
                                        width: "100%",
                                        height: "100%",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center"
                                    }}>
                                        <WebCam
                                            onLandmarksDetected={handleLandmarksDetected}
                                            isActive={showWebcam && isLearning}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "20px",
                            alignItems: "center"
                        }}>
                            {showWebcam && (
                                <div style={{
                                    padding: "24px",
                                    backgroundColor: "#262626",
                                    border: "2px solid #4ade80",
                                    borderRadius: "12px",
                                    minWidth: "300px",
                                    textAlign: "center"
                                }}>
                                    <p style={{
                                        fontSize: "18px",
                                        marginBottom: "12px",
                                        color: "#9ca3af"
                                    }}>
                                        Current Prediction:
                                    </p>
                                    <div style={{
                                        fontSize: "48px",
                                        fontWeight: "bold",
                                        color: prediction === currentCard ? "#4ade80" : "#fbbf24",
                                        minHeight: "60px",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center"
                                    }}>
                                        {isProcessing ? "..." : (prediction || "—")}
                                    </div>
                                    {prediction && prediction === currentCard && (
                                        <p style={{
                                            fontSize: "18px",
                                            color: "#4ade80",
                                            marginTop: "12px",
                                            fontWeight: "600"
                                        }}>
                                            Correct! Good Job! Moving onto next Sign!
                                        </p>
                                    )}
                                    {prediction && prediction !== currentCard && (
                                         <p style={{
                                            fontSize: "18px",
                                            color: "#4ade80",
                                            marginTop: "12px",
                                            fontWeight: "600"
                                        }}>
                                            Incorrect! Adjust your form and try again!
                                        </p>
                                    )}
                                    <p style={{
                                        fontSize: "14px",
                                        color: "#9ca3af",
                                        marginTop: "16px"
                                    }}>
                                        Press <strong style={{ color: "#4ade80" }}>SPACEBAR</strong> to check your sign
                                    </p>
                                </div>
                            )}

                            <button
                                onClick={stopLearning}
                                style={{
                                    padding: "12px 24px",
                                    fontSize: "16px",
                                    backgroundColor: "#ef4444",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "8px",
                                    cursor: "pointer",
                                    fontWeight: "600",
                                    transition: "all 0.2s ease"
                                }}
                                onMouseOver={(e) => {
                                    e.currentTarget.style.backgroundColor = "#dc2626";
                                    e.currentTarget.style.transform = "translateY(-2px)";
                                }}
                                onMouseOut={(e) => {
                                    e.currentTarget.style.backgroundColor = "#ef4444";
                                    e.currentTarget.style.transform = "translateY(0)";
                                }}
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