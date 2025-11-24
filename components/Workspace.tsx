
import React, { useRef, useEffect, useState } from 'react';
import type { ArmConfig, JointAngles, Mode, Point, SimulationStatus, TrialData } from '../types';
import { forwardKinematics } from '../utils/kinematics';

interface WorkspaceProps {
  armConfig: ArmConfig;
  target: Point | null;
  targetRadius: number;
  mode: Mode;
  onClick: (point: Point) => void;
  trialData: TrialData[];
  onTrialChange: (trialIndex: number) => void;
  simulationStatus: SimulationStatus;
  startAngles: JointAngles | null;
}

const HIT_THRESHOLD = 5; // pixels
const MAX_TRAJECTORIES = 5;

export const Workspace: React.FC<WorkspaceProps> = ({
  armConfig,
  target,
  targetRadius,
  mode,
  onClick,
  trialData,
  onTrialChange,
  simulationStatus,
  startAngles,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const animationFrameId = useRef<number>();
  const [localCurrentTrial, setLocalCurrentTrial] = useState(0);
  const [displayAngles, setDisplayAngles] = useState<JointAngles | null>(startAngles);
  const [trajectories, setTrajectories] = useState<Point[][]>([]);
  const currentTrajectory = useRef<Point[]>([]);

  // When simulation stops or parameters change, reset the animation state
  useEffect(() => {
    setLocalCurrentTrial(0);
    onTrialChange(0);
    setDisplayAngles(startAngles);
    setTrajectories([]);
  }, [trialData, startAngles, onTrialChange]);

  // When simulation status changes, ensure internal state is correct
  useEffect(() => {
    if (simulationStatus === 'IDLE') {
        setLocalCurrentTrial(0);
        onTrialChange(0);
        setDisplayAngles(startAngles);
        setTrajectories([]);
    }
  }, [simulationStatus, startAngles, onTrialChange]);


  // Main animation loop driver
  useEffect(() => {
    if (simulationStatus !== 'RUNNING' || trialData.length === 0) {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      return;
    }

    let animationStartTime: number | null = null;
    const animationDuration = 400; // ms for one reach
    const postAnimationPause = 100; // ms pause after reach

    const fromAngles = startAngles || { theta1: 0, theta2: 0 };
    const toAngles = trialData[localCurrentTrial]?.jointAngles;

    if (!toAngles) return;
    
    currentTrajectory.current = [];

    const animate = (timestamp: number) => {
      if (animationStartTime === null) {
        animationStartTime = timestamp;
      }
      const elapsedTime = timestamp - animationStartTime;
      const progress = Math.min(elapsedTime / animationDuration, 1);

      // Simple linear interpolation for a smooth reach
      const interpolatedTheta1 = fromAngles.theta1 + (toAngles.theta1 - fromAngles.theta1) * progress;
      const interpolatedTheta2 = fromAngles.theta2 + (toAngles.theta2 - fromAngles.theta2) * progress;
      
      const currentAngles = { theta1: interpolatedTheta1, theta2: interpolatedTheta2 };
      setDisplayAngles(currentAngles);
      
      const { endEffector } = forwardKinematics(currentAngles, armConfig);
      currentTrajectory.current.push(endEffector);

      if (progress < 1) {
        animationFrameId.current = requestAnimationFrame(animate);
      } else {
        setTrajectories(prev => [currentTrajectory.current, ...prev.slice(0, MAX_TRAJECTORIES - 1)]);
        // After the reach animation finishes, pause, then advance to the next trial
        setTimeout(() => {
          // Check status again in case user paused/stopped during the timeout
          if (simulationStatus === 'RUNNING') {
            const nextTrial = (localCurrentTrial + 1) % trialData.length;
            setLocalCurrentTrial(nextTrial);
            onTrialChange(nextTrial);
          }
        }, postAnimationPause);
      }
    };

    animationFrameId.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [simulationStatus, trialData, localCurrentTrial, startAngles, onTrialChange, armConfig]);

  const getSVGCoordinates = (e: React.MouseEvent<SVGSVGElement>): Point => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const screenCTM = svgRef.current.getScreenCTM();
    if (screenCTM) {
      return pt.matrixTransform(screenCTM.inverse());
    }
    return { x: 0, y: 0 };
  };

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const point = getSVGCoordinates(e);
    onClick(point);
  };
  
  // Determine which posture to render based on the current simulation status
  let anglesToUse: JointAngles;
  if (simulationStatus === 'RUNNING' && displayAngles) {
    anglesToUse = displayAngles;
  } else if (simulationStatus === 'PAUSED') {
    anglesToUse = trialData[localCurrentTrial]?.jointAngles || startAngles || { theta1: 0, theta2: 0 };
  } else { // IDLE
    anglesToUse = startAngles || { theta1: 0, theta2: 0 };
  }

  const { joint1, joint2, endEffector } = forwardKinematics(anglesToUse, armConfig);
  const currentTrialError = trialData[localCurrentTrial]?.error;
  const isHit = currentTrialError !== undefined && currentTrialError <= HIT_THRESHOLD;

  return (
    <div className="w-full h-full bg-gray-800 rounded-lg shadow-inner flex-grow relative overflow-hidden">
      <svg
        ref={svgRef}
        className="w-full h-full"
        viewBox="0 0 500 400"
        onClick={handleClick}
        cursor={mode === 'SET_TARGET' || mode === 'SET_START_EFFECTOR' ? 'crosshair' : 'default'}
      >
        <rect width="500" height="400" fill="transparent" />
        
        {/* Max reach circle */}
        <circle
            cx={armConfig.base.x}
            cy={armConfig.base.y}
            r={armConfig.l1 + armConfig.l2}
            fill="none"
            stroke="#4b5563"
            strokeWidth="1"
            strokeDasharray="4,4"
        />
        
        {/* Trajectories */}
        {trajectories.map((path, index) => (
            <polyline
                key={index}
                points={path.map(p => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="1.5"
                opacity={1 - index / MAX_TRAJECTORIES}
            />
        ))}

        {/* Target Circle */}
        {target !== null && (
          <g>
            <circle
              cx={target.x}
              cy={target.y}
              r={targetRadius}
              fill="rgba(244, 63, 94, 0.1)"
              stroke="#f43f5e"
              strokeWidth="2"
              strokeDasharray="5,5"
            />
             <circle cx={target.x} cy={target.y} r="3" fill="#f43f5e" />
            <text x={target.x + targetRadius + 5} y={target.y} fill="#f43f5e" fontFamily="sans-serif" fontSize="12" dominantBaseline="middle">
              Task Goal
            </text>
          </g>
        )}

        {/* Arm */}
        <g stroke="#e5e7eb" strokeWidth="5" strokeLinecap="round">
          {/* Link 1 */}
          <line x1={joint1.x} y1={joint1.y} x2={joint2.x} y2={joint2.y} />
          {/* Link 2 */}
          <line x1={joint2.x} y1={joint2.y} x2={endEffector.x} y2={endEffector.y} />
        </g>
        
        {/* Joints */}
        <g fill="#06b6d4">
          <circle cx={joint1.x} cy={joint1.y} r="8" />
          <circle cx={joint2.x} cy={joint2.y} r="7" />
          <circle cx={endEffector.x} cy={endEffector.y} r="6" />
        </g>

        {/* Hit/Miss feedback */}
        {(simulationStatus === 'PAUSED' || (simulationStatus !== 'RUNNING' && localCurrentTrial > 0)) && currentTrialError !== undefined && (
             <circle cx={endEffector.x} cy={endEffector.y} r="12" fill="none" stroke={isHit ? '#34d399' : '#ef4444'} strokeWidth="2">
                <animate attributeName="r" from="6" to="12" dur="0.3s" fill="freeze" />
                <animate attributeName="opacity" from="1" to="0" dur="0.3s" fill="freeze" />
             </circle>
        )}

        {/* Mode Indicator */}
        {mode === 'SET_TARGET' && (
          <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle" fill="rgba(255, 255, 255, 0.7)" fontSize="24" className="pointer-events-none">
            Click to set target point
          </text>
        )}
        {mode === 'SET_START_EFFECTOR' && (
          <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle" fill="rgba(255, 255, 255, 0.7)" fontSize="24" className="pointer-events-none">
            Click within reach to set start position
          </text>
        )}
      </svg>
    </div>
  );
};
