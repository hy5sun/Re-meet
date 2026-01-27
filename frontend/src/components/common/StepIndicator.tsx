import { useNavigate } from "react-router-dom";
import { useUIStore } from "@/stores/uiStore";

interface StepIndicatorProps {
  steps: string[];
  currentStep: number;
}

const StepIndicator = ({ steps, currentStep }: StepIndicatorProps) => {
  const navigate = useNavigate();
  const { completedSteps } = useUIStore();

  // 각 스텝 번호에 해당하는 경로 설정 (App.tsx의 Route와 일치해야 함)
  const stepPaths = ["/upload/image", "/survey", "/result"];

  const handleStepClick = (index: number) => {
    if (index < currentStep) {
      navigate(stepPaths[index]);
      return;
    }

    const isPreviousStepCompleted = completedSteps[index - 1];
    
    if (index > currentStep && isPreviousStepCompleted) {
      navigate(stepPaths[index]);
    }
  };

  return (
    <div className="flex items-center justify-center gap-4 w-full">
      {steps.map((step, index) => {
        const isActive = index <= currentStep;
        const isLast = index === steps.length - 1;
        
        // 클릭 가능 여부 판단
        const isClickable = index < currentStep || (index > currentStep && completedSteps[index - 1]);

        return (
          <div key={step} className="flex items-center">
            <div 
              className={`flex flex-col items-center gap-2 ${isClickable ? "cursor-pointer" : "cursor-default"}`}
              onClick={() => handleStepClick(index)}
            >
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors ${
                  isActive
                    ? "border-blue-500 bg-blue-500 text-white"
                    : "border-zinc-700 bg-zinc-900 text-zinc-500"
                } ${isClickable && !isActive ? "hover:border-blue-400" : ""}`}
              >
                {isActive ? (
                  <div className="h-2.5 w-2.5 rounded-full bg-white" />
                ) : (
                  <span className="text-xs">{index + 1}</span>
                )}
              </div>
              <span
                className={`text-xs font-medium ${
                  isActive ? "text-white" : "text-zinc-600"
                }`}
              >
                {step}
              </span>
            </div>

            {!isLast && (
              <div
                className={`mx-4 h-[1px] w-16 ${
                  index < currentStep ? "bg-blue-500" : "bg-zinc-800"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default StepIndicator;