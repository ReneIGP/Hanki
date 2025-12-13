import { Button } from "./ui/button";

interface LearningStartScreenProps {
    onStart: () => void;
}

export function LearningStartScreen({ onStart }: LearningStartScreenProps) {
    return (
        <div className="text-justify flex flex-col justify-center items-center">
            <p className="text-lg leading-relaxed max-w-xl p-4">
                Welcome to the ASL learning experience! Click the button below to begin! your
                practice session. You will be shown a sign to practice. Demonstrate it
                using your webcam. Press the spacebar to start recording, then press space again to
                stop and to check the prediction of our AI model.
            </p>

            <Button onClick={onStart} className="bg-green-900 text-xl cursor-pointer">
                Start Learning
            </Button>
        </div>
    );
}
