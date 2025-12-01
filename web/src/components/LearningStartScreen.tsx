interface LearningStartScreenProps {
    onStart: () => void;
}

export function LearningStartScreen({ onStart }: LearningStartScreenProps) {
    return (
  
            
        <div className="text-justify flex flex-col justify-center items-center flex-1">
        
            <p className="text-lg leading-relaxed mb-8 max-w-xl text-green-400">
                Welcome to the ASL learning experience. Click the button below to begin your practice session.
                You'll be shown a sign to practice, then demonstrate it using your webcam and press the spacebar
                to check the prediction of our AI model.
            </p>

            <button
                onClick={onStart}
                className="px-8 py-4 text-lg bg-green-400 text-white-900 rounded-lg font-semibold transition-all duration-200 hover:bg-green-600 hover:-translate-y-0.5"
            >
                Start Learning
            </button>
        </div>
        
    );
}
