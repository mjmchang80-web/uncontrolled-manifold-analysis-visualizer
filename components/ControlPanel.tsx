
import React from 'react';
import type { Mode, Point, SimulationStatus, VarianceData } from '../types';
import { InfoIcon } from './icons';

interface ControlPanelProps {
  mode: Mode;
  onSetTarget: () => void;
  onSetStartPosition: () => void;
  onReset: () => void;
  target: Point | null;
  startEffectorPosition: Point | null;
  hasTrialData: boolean;
  totalVariability: number;
  setTotalVariability: (value: number) => void;
  ucmPercentage: number;
  setUcmPercentage: (value: number) => void;
  varianceData: VarianceData | null;
  onOpenInfo: () => void;
  numTrials: number;
  setNumTrials: (value: number) => void;
  l1: number;
  setL1: (value: number) => void;
  l2: number;
  setL2: (value: number) => void;
  simulationStatus: SimulationStatus;
  onStart: () => void;
  onPause: () => void;
  onStop: () => void;
}

const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; color?: 'cyan' | 'gray' | 'red' | 'green' }> = 
({ children, className, active, color = 'gray', ...props }) => {
  const baseClasses = "px-4 py-2 rounded-md font-semibold text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const colorClasses = {
      cyan: "bg-cyan-600 text-white hover:bg-cyan-500 focus:ring-cyan-400",
      gray: "bg-gray-700 text-gray-200 hover:bg-gray-600 focus:ring-gray-500",
      red: "bg-red-600 text-white hover:bg-red-500 focus:ring-red-400",
      green: "bg-green-600 text-white hover:bg-green-500 focus:ring-green-400",
  };

  const activeClasses = active ? "ring-2 ring-offset-2 ring-offset-gray-800 ring-cyan-400 shadow-lg" : "";
  
  return (
    <button className={`${baseClasses} ${colorClasses[color]} ${activeClasses} ${className}`} {...props}>
      {children}
    </button>
  );
};

const Slider: React.FC<{label: string, value: number, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, min: number, max: number, step: number, colorClass: string, disabled?: boolean}> = 
({label, value, onChange, min, max, step, colorClass, disabled}) => (
    <div className="flex-1 min-w-[200px]">
        <label className="block text-sm font-medium text-gray-400">{label}: <span className={`${colorClass} font-mono`}>{value.toFixed(3)}</span></label>
        <input 
            type="range" 
            min={min} 
            max={max} 
            step={step} 
            value={value} 
            onChange={onChange}
            disabled={disabled}
            className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer disabled:cursor-not-allowed"
        />
    </div>
);


export const ControlPanel: React.FC<ControlPanelProps> = ({ 
    mode, onSetTarget, onSetStartPosition, onReset, target, startEffectorPosition, hasTrialData, 
    totalVariability, setTotalVariability, ucmPercentage, setUcmPercentage, varianceData, onOpenInfo,
    numTrials, setNumTrials, l1, setL1, l2, setL2, simulationStatus, onStart, onPause, onStop
}) => {
  const isReadOnly = simulationStatus === 'RUNNING';
  
  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-inner flex flex-col gap-4">
      <div className="flex flex-wrap gap-4 items-center justify-between">
        {/* Setup Controls */}
        <div className="flex flex-wrap gap-2 items-center">
            <Button onClick={onSetTarget} active={mode === 'SET_TARGET'} color="gray">Set Target</Button>
            <Button onClick={onSetStartPosition} active={mode === 'SET_START_EFFECTOR'} color="gray">Set Start Position</Button>
            <Button onClick={onReset} color="gray">Reset</Button>
        </div>

        {/* Position Info */}
        <div className="flex-grow flex justify-center gap-6">
            <div className="text-center">
                <p className="text-sm text-gray-400">Start Effector (X, Y)</p>
                <p className="text-lg font-mono font-bold text-cyan-400">
                    {startEffectorPosition !== null ? `(${startEffectorPosition.x.toFixed(0)}, ${startEffectorPosition.y.toFixed(0)})` : 'Not set'}
                </p>
            </div>
            <div className="text-center">
                <p className="text-sm text-gray-400">Task Goal (X, Y)</p>
                <p className="text-lg font-mono font-bold text-cyan-400">
                    {target !== null ? `(${target.x.toFixed(0)}, ${target.y.toFixed(0)})` : 'Not set'}
                </p>
            </div>
        </div>
        
        <button onClick={onOpenInfo} className="text-gray-400 hover:text-cyan-400 transition-colors" aria-label="Show info modal">
          <InfoIcon />
        </button>
      </div>

      <div className="border-t border-gray-700 pt-4 flex flex-col gap-4">
        {/* Parameters */}
        <div className="flex flex-wrap gap-4 items-start">
            <Slider 
                label="Total Joint Variability"
                value={totalVariability}
                onChange={e => setTotalVariability(parseFloat(e.target.value))}
                min={0} max={0.5} step={0.01}
                colorClass="text-cyan-400"
                disabled={isReadOnly}
            />
            <div className="flex-1 min-w-[200px]">
                <label className="block text-sm font-medium text-gray-400">
                    Variability Distribution
                </label>
                <input 
                    type="range" 
                    min={0} 
                    max={100} 
                    step={1} 
                    value={ucmPercentage} 
                    onChange={e => setUcmPercentage(parseInt(e.target.value, 10))}
                    disabled={isReadOnly}
                    className="w-full h-2 bg-gradient-to-r from-red-500 to-green-500 rounded-lg appearance-none cursor-pointer disabled:cursor-not-allowed"
                />
                 <div className="flex justify-between text-xs font-mono mt-1">
                    <span className="text-red-400">{100 - ucmPercentage}% Bad</span>
                    <span className="text-green-400">{ucmPercentage}% Good</span>
                </div>
            </div>
             <div className="flex items-end gap-4">
                <div className="flex items-center gap-2">
                    <label htmlFor="l1" className="text-sm font-medium text-gray-400 whitespace-nowrap">L1:</label>
                    <input
                        id="l1"
                        type="number"
                        value={l1}
                        onChange={(e) => setL1(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        disabled={isReadOnly}
                        className="w-20 bg-gray-700 text-white rounded-md p-1.5 text-center font-mono focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <label htmlFor="l2" className="text-sm font-medium text-gray-400 whitespace-nowrap">L2:</label>
                    <input
                        id="l2"
                        type="number"
                        value={l2}
                        onChange={(e) => setL2(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        disabled={isReadOnly}
                        className="w-20 bg-gray-700 text-white rounded-md p-1.5 text-center font-mono focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <label htmlFor="numTrials" className="text-sm font-medium text-gray-400 whitespace-nowrap"># Trials:</label>
                    <input
                        id="numTrials"
                        type="number"
                        value={numTrials}
                        onChange={(e) => setNumTrials(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        disabled={isReadOnly}
                        className="w-20 bg-gray-700 text-white rounded-md p-1.5 text-center font-mono focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                    />
                </div>
            </div>
        </div>

        {/* Playback & Analysis */}
        <div className="border-t border-gray-700 pt-4 flex flex-wrap gap-4 items-center justify-between">
            <div className="flex gap-2">
                {simulationStatus !== 'RUNNING' && (
                    <Button onClick={onStart} disabled={!hasTrialData} color="green">
                        {simulationStatus === 'PAUSED' ? 'Resume' : 'Start'}
                    </Button>
                )}
                {simulationStatus === 'RUNNING' && (
                    <Button onClick={onPause} color="gray">Pause</Button>
                )}
                <Button onClick={onStop} disabled={!hasTrialData || simulationStatus === 'IDLE'} color="red">Stop</Button>
            </div>
            <div className="bg-gray-900/50 p-3 rounded-md flex flex-wrap gap-x-6 gap-y-1 justify-center">
                <p className="w-full text-sm text-gray-400 text-center mb-1">Analysis</p>
                {varianceData ? (
                    <>
                        <div className="text-center font-mono text-green-400"><span className="text-xs text-gray-400">V_UCM</span><br/>{varianceData.vUCM.toExponential(2)}</div>
                        <div className="text-center font-mono text-red-400"><span className="text-xs text-gray-400">V_ORT</span><br/>{varianceData.vORT.toExponential(2)}</div>
                        <div className="text-center font-mono text-cyan-400 text-lg"><span className="text-xs text-gray-400">Ratio</span><br/><span className="font-bold">{varianceData.ratio.toFixed(2)}</span></div>
                    </>
                ) : <div className="font-mono text-gray-500 text-lg">N/A</div>}
            </div>
        </div>
      </div>
    </div>
  );
};
