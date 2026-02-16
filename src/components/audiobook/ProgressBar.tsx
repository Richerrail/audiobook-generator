'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Step {
  id: number;
  title: string;
  description: string;
}

interface ProgressBarProps {
  steps: Step[];
  currentStep: number;
  completedSteps: number[];
}

export function ProgressBar({ steps, currentStep, completedSteps }: ProgressBarProps) {
  return (
    <div className="w-full">
      {/* Desktop View */}
      <div className="hidden md:flex items-center justify-between">
        {steps.map((step, index) => {
          const isCompleted = completedSteps.includes(step.id);
          const isCurrent = currentStep === step.id;
          const isLast = index === steps.length - 1;
          
          return (
            <div key={step.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-200',
                    isCompleted && 'bg-primary border-primary text-primary-foreground',
                    isCurrent && !isCompleted && 'bg-primary/10 border-primary text-primary',
                    !isCompleted && !isCurrent && 'bg-muted border-muted-foreground/30 text-muted-foreground'
                  )}
                >
                  {isCompleted ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <span className="text-sm font-bold">{step.id}</span>
                  )}
                </div>
                
                <div className="mt-2 text-center">
                  <p
                    className={cn(
                      'text-sm font-medium',
                      (isCompleted || isCurrent) ? 'text-foreground' : 'text-muted-foreground'
                    )}
                  >
                    {step.title}
                  </p>
                  <p className="text-xs text-muted-foreground hidden lg:block">
                    {step.description}
                  </p>
                </div>
              </div>
              
              {!isLast && (
                <div className="flex-1 mx-2 h-0.5 bg-muted-foreground/30 relative top-[-20px]">
                  <div
                    className={cn(
                      'h-full bg-primary transition-all duration-500',
                      isCompleted ? 'w-full' : 'w-0'
                    )}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {/* Mobile View */}
      <div className="md:hidden">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all',
                completedSteps.includes(currentStep)
                  ? 'bg-primary border-primary text-primary-foreground'
                  : 'bg-primary/10 border-primary text-primary'
              )}
            >
              {completedSteps.includes(currentStep) ? (
                <Check className="w-4 h-4" />
              ) : (
                <span className="text-sm font-bold">{currentStep}</span>
              )}
            </div>
            <div>
              <p className="text-sm font-medium">
                {steps.find(s => s.id === currentStep)?.title}
              </p>
            </div>
          </div>
          
          <span className="text-sm text-muted-foreground">
            Étape {currentStep} sur {steps.length}
          </span>
        </div>
        
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ 
              width: `${(completedSteps.length / steps.length) * 100}%` 
            }}
          />
        </div>
      </div>
    </div>
  );
}
