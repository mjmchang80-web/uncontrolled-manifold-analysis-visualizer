
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Workspace } from './components/Workspace';
import { JointSpacePlot } from './components/JointSpacePlot';
import { ControlPanel } from './components/ControlPanel';
import { InfoModal } from './components/InfoModal';
import type { ArmConfig, Mode, Point, TrialData, UCMData, VarianceData, SimulationStatus, JointAngles } from './types';
import { calculateUCMForCircleBoundary, generateTrialData, calculateVariances, inverseKinematics, forwardKinematics, findClosestUCMPoint } from './utils/kinematics';

const TARGET_RADIUS = 30;
const BASE_POSITION: Point = { x: 250, y: 200 };
const DEFAULT_START_ANGLES: JointAngles = { theta1: Math.PI / 4, theta2: Math.PI / 4 };

const App: React.FC = () => {
  const [mode, setMode] = useState<Mode>('IDLE');
  const [simulationStatus, setSimulationStatus] = useState<SimulationStatus>('IDLE');
  const [target, setTarget] = useState<Point | null>({ x: 200, y: 150 });
  const [startAngles, setStartAngles] = useState<JointAngles>(DEFAULT_START_ANGLES);
  const [ucmGoalAngles, setUcmGoalAngles] = useState<JointAngles | null>(null);
  
  // State for parameters
  const [l1, setL1] = useState(100);
  const [l2, setL2] = useState(80);
  const [totalVariability, setTotalVariability] = useState(0.1);
  const [ucmPercentage, setUcmPercentage] = useState(80);
  const [numTrials, setNumTrials] = useState(50);

  // State for data
  const [ucmData, setUcmData] = useState<UCMData[]>([]);
  const [trialData, setTrialData] = useState<TrialData[]>([]);
  const [varianceData, setVarianceData] = useState<VarianceData | null>(null);
  const [currentTrial, setCurrentTrial] = useState(0);

  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);

  const armConfig: ArmConfig = useMemo(() => ({ l1, l2, base: BASE_POSITION }), [l1, l2]);
  
  const startEffectorPosition = useMemo(() => {
      return forwardKinematics(startAngles, armConfig).endEffector;
  }, [startAngles, armConfig]);

  const handleReset = useCallback(() => {
    setMode('IDLE');
    setSimulationStatus('IDLE');
    setTarget({ x: 200, y: 150 });
    setStartAngles(DEFAULT_START_ANGLES);
    setUcmGoalAngles(null);
    setL1(100);
    setL2(80);
    setTotalVariability(0.1);
    setUcmPercentage(80);
    setNumTrials(50);
    setTrialData([]);
    setUcmData([]);
    setVarianceData(null);
    setCurrentTrial(0);
  }, []);

  // Recalculate everything when parameters change
  useEffect(() => {
    if (!target) {
        setUcmData([]);
        setTrialData([]);
        setVarianceData(null);
        return;
    };

    if (simulationStatus === 'RUNNING' || simulationStatus === 'PAUSED') {
        handleStop();
    }

    const ucm = calculateUCMForCircleBoundary(target, TARGET_RADIUS, armConfig);
    setUcmData(ucm);
    
    const goal = findClosestUCMPoint(startAngles, ucm);
    setUcmGoalAngles(goal);
    
    if (goal) {
      const ucmStdDev = totalVariability * (ucmPercentage / 100);
      const orthoStdDev = totalVariability * (1 - ucmPercentage / 100);

      const trials = generateTrialData(goal, ucm, ucmStdDev, orthoStdDev, numTrials, armConfig, target, TARGET_RADIUS);
      setTrialData(trials);
      
      const variances = calculateVariances(trials, ucm, goal);
      setVarianceData(variances);
    } else {
      setTrialData([]);
      setVarianceData(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, startAngles, armConfig, totalVariability, ucmPercentage, numTrials]);


  const handleWorkspaceClick = useCallback((point: Point) => {
    const maxReach = armConfig.l1 + armConfig.l2;
    const distFromBase = Math.sqrt((point.x - armConfig.base.x)**2 + (point.y - armConfig.base.y)**2);

    if (distFromBase > maxReach) {
        // Click is outside the reachable area
        return; 
    }

    if (mode === 'SET_TARGET') {
      setTarget(point);
      setMode('IDLE');
    } else if (mode === 'SET_START_EFFECTOR') {
      const angles = inverseKinematics(point, armConfig);
      if (angles) {
        setStartAngles(angles);
      }
      setMode('IDLE');
    }
  }, [mode, armConfig]);

  const handleSetTarget = () => setMode(prev => prev === 'SET_TARGET' ? 'IDLE' : 'SET_TARGET');
  const handleSetStartPosition = () => setMode(prev => prev === 'SET_START_EFFECTOR' ? 'IDLE' : 'SET_START_EFFECTOR');
  
  const handleStart = () => {
    if (trialData.length > 0) {
      if (simulationStatus === 'IDLE') {
        setCurrentTrial(0);
      }
      setSimulationStatus('RUNNING');
    }
  };
  const handlePause = () => setSimulationStatus('PAUSED');
  const handleStop = () => {
    setSimulationStatus('IDLE');
    setCurrentTrial(0);
  };

  return (
    <div className="flex flex-col h-screen w-screen p-4 gap-4 overflow-hidden">
      <header className="flex-shrink-0">
        <h1 className="text-3xl font-bold text-center text-cyan-400">Uncontrolled Manifold (UCM) Analysis Visualizer</h1>
      </header>
      
      <main className="flex-grow flex flex-col lg:flex-row gap-4 min-h-0">
        <div className="w-full lg:w-3/5 h-full min-h-[300px]">
           <Workspace
            armConfig={armConfig}
            target={target}
            targetRadius={TARGET_RADIUS}
            mode={mode}
            onClick={handleWorkspaceClick}
            trialData={trialData}
            onTrialChange={setCurrentTrial}
            simulationStatus={simulationStatus}
            startAngles={startAngles}
          />
        </div>
        <div className="w-full lg:w-2/5 h-full min-h-[400px]">
          <JointSpacePlot 
            ucmData={ucmData} 
            trialData={trialData}
            currentTrial={currentTrial}
            ucmGoalAngles={ucmGoalAngles}
          />
        </div>
      </main>
      
      <footer className="flex-shrink-0">
        <ControlPanel
            mode={mode}
            onSetTarget={handleSetTarget}
            onSetStartPosition={handleSetStartPosition}
            onReset={handleReset}
            target={target}
            startEffectorPosition={startEffectorPosition}
            hasTrialData={trialData.length > 0}
            totalVariability={totalVariability}
            setTotalVariability={setTotalVariability}
            ucmPercentage={ucmPercentage}
            setUcmPercentage={setUcmPercentage}
            varianceData={varianceData}
            onOpenInfo={() => setIsInfoModalOpen(true)}
            numTrials={numTrials}
            setNumTrials={setNumTrials}
            l1={l1}
            setL1={setL1}
            l2={l2}
            setL2={setL2}
            simulationStatus={simulationStatus}
            onStart={handleStart}
            onPause={handlePause}
            onStop={handleStop}
        />
      </footer>

      {isInfoModalOpen && <InfoModal onClose={() => setIsInfoModalOpen(false)} />}
    </div>
  );
};

export default App;
