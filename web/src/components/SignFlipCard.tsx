import type { Dispatch, SetStateAction } from "react";
import { WebCam } from "./Webcam";
import type { Label } from "@/pages/UserStats";

interface SignFlipCardProps {
  sign: Label | null;
  showWebcam: boolean;
  revealImage: boolean;
  isLearning: boolean;
  setHandDetected: Dispatch<SetStateAction<boolean>>;
  onLandmarksDetected: (landmarks: number[] | null) => void;
}

export function SignFlipCard({
  sign,
  showWebcam,
  revealImage,
  isLearning,
  onLandmarksDetected,
  setHandDetected,
}: SignFlipCardProps) {
  return (
    <div
      className="w-[min(700px,50vw)] h-[min(525px,60vh)] shrink-0"
      style={{ perspective: "1000px" }}
    >
      <div
        className="relative w-full h-full transition-transform duration-700"
        style={{
          transformStyle: "preserve-3d",
          transform: showWebcam ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        {/* FRONT SIDE*/}
        <div
          className="absolute w-full h-full border-2 border-green-400 rounded-xl flex flex-col items-center justify-center p-4"
          style={{ backfaceVisibility: "hidden" }}
        >
          {revealImage && sign ? (
            // Hint mode
            <>
              <p className="text-xl mb-2 text-gray-400">Hand Shape:</p>
              <div className="flex-1 w-full h-full relative pb-4">
                {sign.example_image ? (
                  <img
                    src={sign.example_image}
                    alt={`Sign for ${sign.name}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-400">
                    No example image available.
                  </div>
                )}
              </div>
            </>
          ) : (
            // Default mode
            <div className="text-center">
              <p className="text-xl mb-4 text-gray-400">Loading sign...</p>
            </div>
          )}
        </div>

        {/* BACK SIDE (WEBCAM) */}
        <div
          className="absolute w-full h-full  border-2 border-green-400 rounded-xl overflow-hidden flex items-center justify-center"
          style={{
            transform: "rotateY(180deg)",
            backfaceVisibility: "hidden",
          }}
        >
          <WebCam
            onLandmarksDetected={onLandmarksDetected}
            setHandDetected={setHandDetected}
            isActive={showWebcam && isLearning}
          />
        </div>
      </div>
    </div>
  );
}