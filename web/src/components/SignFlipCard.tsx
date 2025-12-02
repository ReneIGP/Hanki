import { WebCam } from "./Webcam";

interface SignFlipCardProps {
    sign: string;
    showWebcam: boolean;
    isLearning: boolean;
    onLandmarksDetected: (landmarks: any) => void;
}

export function SignFlipCard({
    sign,
    showWebcam,
    isLearning,
    onLandmarksDetected
}: SignFlipCardProps) {

    return (
        <div
            className="w-[min(700px,50vw)] h-[min(525px,60vh)] flex-shrink-0"
            style={{ perspective: "1000px" }}
        >
            <div
                className="relative w-full h-full transition-transform duration-700"
                style={{
                    transformStyle: "preserve-3d",
                    transform: showWebcam ? "rotateY(180deg)" : "rotateY(0deg)"
                }}
            >
                {/* FRONT SIDE */}
                <div
                    className="absolute w-full h-full bg-neutral-800 border-2 border-green-400 rounded-xl flex items-center justify-center"
                    style={{ backfaceVisibility: "hidden" }}
                >
                    <div className="text-center">
                        <p className="text-xl mb-4 text-gray-400">Practice this sign:</p>
                        <h2 className="text-6xl font-bold uppercase text-green-400">{sign}</h2>
                    </div>
                </div>

                {/* BACK SIDE (WEBCAM) */}
                <div
                    className="absolute w-full h-full bg-neutral-800 border-2 border-green-400 rounded-xl overflow-hidden flex items-center justify-center"
                    style={{
                        transform: "rotateY(180deg)",
                        backfaceVisibility: "hidden"
                    }}
                >
                    <WebCam
                        onLandmarksDetected={onLandmarksDetected}
                        isActive={showWebcam && isLearning}
                    />
                </div>
            </div>
        </div>
    );
}
