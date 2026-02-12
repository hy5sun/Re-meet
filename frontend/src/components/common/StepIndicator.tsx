import { clsx } from 'clsx';
import { useNavigate, useLocation } from 'react-router-dom';

interface StepIndicatorProps {
  type: 'create' | 'prePhoto';
  className?: string;
}

const StepIndicator = ({ type, className }: StepIndicatorProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const config = {
    create: {
      steps: ['업로드', '설문', '결과'],
      paths: ['/AIgenerate/upload/image', '/AIgenerate/survey', '/AIgenerate/result'],
      currentStep: 0,
    },
    prePhoto: {
      steps: ['메이트 선택', '대기실', '배경 선택', '촬영 준비'],
      paths: ['/pre-photo/select-ai', '/pre-photo/waiting-room', '/pre-photo/select-bg', '/pre-photo/waiting'],
      currentStep: 0,
    }
  };

  const currentConfig = config[type];
  const currentIndex = currentConfig.paths.indexOf(location.pathname);
  const activeStep = currentIndex === -1 ? 0 : currentIndex;

  const handleStepClick = (index: number) => {
    if (index < activeStep) {
      navigate(currentConfig.paths[index]);
    }
  };

  return (
    <div className={clsx("w-full  flex flex-col items-center", className)}>
      <div className="relative flex justify-between items-center w-full max-w-md px-4">
        <div className="absolute top-[14px] left-8 right-8 h-[1.5px] bg-white/30 backdrop-blur-sm -z-10" />
        
        <div 
          className="absolute top-[14px] left-8 h-[1.5px] bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.6)] transition-all duration-500 ease-out -z-10"
          style={{ width: `calc(${(activeStep / (currentConfig.steps.length - 1)) * 100}% - 64px)` }}
        />

        {currentConfig.steps.map((label, index) => {
          const isActive = index <= activeStep;
          const isCurrent = index === activeStep;

          return (
            <div 
              key={label} 
              className={clsx(
                "flex flex-col items-center gap-2 cursor-pointer group",
                index > activeStep && "cursor-not-allowed opacity-60"
              )}
              onClick={() => handleStepClick(index)}
            >
              {/* 원형 포인트 */}
              <div className={clsx(
                "w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 border-2",
                isCurrent 
                  ? "bg-sky-400 border-sky-400 text-white shadow-lg scale-110 ring-4 ring-sky-100/50" 
                  : isActive 
                    ? "bg-white border-sky-400 text-sky-500" 
                    : "bg-white/40 border-white/60 text-slate-400 backdrop-blur-md"
              )}>
                <span className="text-xs font-bold">{index + 1}</span>
              </div>
              
              {/* <div className={clsx(
                "w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 border-2",
                isCurrent 
                  ? "bg-white border-sky-400 text-sky-500 shadow-lg scale-110 ring-4 ring-sky-100/50" 
                  : isActive 
                    ? "bg-sky-400 border-sky-400 text-white" 
                    : "bg-white/40 border-white/60 text-slate-400 backdrop-blur-md"
              )}>
                <span className="text-xs font-bold">{index + 1}</span>
              </div> */}

              <span className={clsx(
                "text-[10px] font-medium transition-colors duration-300",
                isActive ? "text-sky-600 font-bold" : "text-slate-400"
              )}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StepIndicator;