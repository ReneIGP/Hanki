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
    const [progress, setProgress] = useState(allSigns.length - 1);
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
            }, 1500);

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
            console.log(currentLandmarks.current)
            const response = await apiClient.post('api/models/predict/ ', {
                data: currentLandmarks.current
            }
            );
            console.log(response.data.prediction);
            setPrediction(response.data.prediction);
            console.log(currentCard);

            // if correct sign, change progress and pop from allsigns and add to leanred set
            if (response.data.prediction === currentCard) {
                const popped = allSigns.pop();
                if (popped) {
                    setLearnedSet(prev => [...prev, popped]);
                }
                
                setProgress(progress-1);
                console.log(progress);
            }

            setTimeout(() =>{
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
    }, [isProcessing, currentCard, progress, prediction, setPrediction, pickNextSign, setLearnedSet]);

    const startLearning = () => {
        setCurrentCard(allSigns[progress]);
        setIsLearning(true);

        // Flip to webcam after a short delay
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
            backgroundColor: "#0a0a0a",
            color: "#00ff00",
            padding: "40px 20px",
            fontFamily: "Arial, sans-serif"
        }}>
            <div style={{
                maxWidth: "1200px",
                margin: "0 auto"
            }}>
                <h1 style={{
                    fontSize: "48px",
                    marginBottom: "20px",
                    textAlign: "center",
                    textShadow: "0 0 10px #00ff00"
                }}>
                    Let's Start Learning
                </h1>

                {!isLearning ? (
                    <div style={{
                        textAlign: "center",
                        marginTop: "60px"
                    }}>
                        <p style={{
                            fontSize: "20px",
                            lineHeight: "1.8",
                            marginBottom: "40px",
                            maxWidth: "800px",
                            margin: "0 auto 40px",
                            color: "#00cc00"
                        }}>
                            Welcome to the ASL learning experience. Click the button below to begin your practice session.
                            You'll be shown a random sign to practice, and then you can demonstrate it using your webcam.
                        </p>

                        <button
                            onClick={startLearning}
                            style={{
                                padding: "20px 40px",
                                fontSize: "24px",
                                backgroundColor: "#00ff00",
                                color: "#0a0a0a",
                                border: "none",
                                borderRadius: "10px",
                                cursor: "pointer",
                                fontWeight: "bold",
                                boxShadow: "0 0 20px #00ff00",
                                transition: "all 0.3s ease"
                            }}
                            onMouseOver={(e) => {
                                e.currentTarget.style.backgroundColor = "#00cc00";
                                e.currentTarget.style.transform = "scale(1.05)";
                            }}
                            onMouseOut={(e) => {
                                e.currentTarget.style.backgroundColor = "#00ff00";
                                e.currentTarget.style.transform = "scale(1)";
                            }}
                        >
                            Start Learning
                        </button>
                    </div>
                ) : (
                    <div style={{
                        marginTop: "60px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "40px"
                    }}>
                        {/* Flip Card Container */}
                        <div style={{
                            perspective: "1000px",
                            width: "800px",
                            height: "600px"
                        }}>
                            <div style={{
                                position: "relative",
                                width: "100%",
                                height: "100%",
                                transition: "transform 0.8s",
                                transformStyle: "preserve-3d",
                                transform: showWebcam ? "rotateY(180deg)" : "rotateY(0deg)"
                            }}>
                                {/* Front of card - Word display */}
                                <div style={{
                                    position: "absolute",
                                    width: "100%",
                                    height: "100%",
                                    backfaceVisibility: "hidden",
                                    backgroundColor: "#1a1a1a",
                                    border: "3px solid #00ff00",
                                    borderRadius: "20px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    boxShadow: "0 0 30px #00ff00"
                                }}>
                                    <div style={{ textAlign: "center" }}>
                                        <p style={{
                                            fontSize: "32px",
                                            marginBottom: "20px",
                                            color: "#00cc00"
                                        }}>
                                            Practice this sign:
                                        </p>
                                        <h2 style={{
                                            fontSize: "80px",
                                            fontWeight: "bold",
                                            textTransform: "uppercase",
                                            textShadow: "0 0 20px #00ff00"
                                        }}>
                                            {currentCard}
                                        </h2>
                                    </div>
                                </div>

                                {/* Back of card - Webcam */}
                                <div style={{
                                    position: "absolute",
                                    width: "100%",
                                    height: "100%",
                                    backfaceVisibility: "hidden",
                                    transform: "rotateY(180deg)",
                                    backgroundColor: "#1a1a1a",
                                    border: "3px solid #00ff00",
                                    borderRadius: "20px",
                                    overflow: "hidden",
                                    boxShadow: "0 0 30px #00ff00"
                                }}>
                                    <WebCam
                                        onLandmarksDetected={handleLandmarksDetected}
                                        isActive={showWebcam && isLearning}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Prediction Display */}
                        {showWebcam && (
                            <div style={{
                                padding: "30px",
                                backgroundColor: "#1a1a1a",
                                border: "3px solid #00ff00",
                                borderRadius: "15px",
                                minWidth: "400px",
                                textAlign: "center",
                                boxShadow: "0 0 20px #00ff00"
                            }}>
                                <p style={{
                                    fontSize: "24px",
                                    marginBottom: "15px",
                                    color: "#00cc00"
                                }}>
                                    Current Prediction:
                                </p>
                                <div style={{
                                    fontSize: "64px",
                                    fontWeight: "bold",
                                    color: prediction === currentCard ? "#00ff00" : "#ffaa00",
                                    textShadow: `0 0 20px ${prediction === currentCard ? "#00ff00" : "#ffaa00"}`,
                                    minHeight: "80px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center"
                                }}>
                                    {isProcessing ? "..." : (prediction || "—")}
                                </div>
                                {prediction && prediction === currentCard && (
                                    <p style={{
                                        fontSize: "20px",
                                        color: "#00ff00",
                                        marginTop: "15px",
                                        fontWeight: "bold"
                                    }}>
                                        ✓ Correct!
                                    </p>
                                )}
                                <p style={{
                                    fontSize: "16px",
                                    color: "#00cc00",
                                    marginTop: "20px",
                                    fontStyle: "italic"
                                }}>
                                    Press <strong>SPACEBAR</strong> to check your sign
                                </p>
                            </div>
                        )}

                        {/* Stop button */}
                        <button
                            onClick={stopLearning}
                            style={{
                                padding: "15px 30px",
                                fontSize: "20px",
                                backgroundColor: "#ff0000",
                                color: "white",
                                border: "none",
                                borderRadius: "10px",
                                cursor: "pointer",
                                fontWeight: "bold",
                                boxShadow: "0 0 20px #ff0000",
                                transition: "all 0.3s ease"
                            }}
                            onMouseOver={(e) => {
                                e.currentTarget.style.backgroundColor = "#cc0000";
                                e.currentTarget.style.transform = "scale(1.05)";
                            }}
                            onMouseOut={(e) => {
                                e.currentTarget.style.backgroundColor = "#ff0000";
                                e.currentTarget.style.transform = "scale(1)";
                            }}
                        >
                            Stop Learning
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}