
export interface Point {
  x: number;
  y: number;
}

export interface JointAngles {
  theta1: number; // in radians
  theta2: number; // in radians
}

export interface ArmConfig {
  l1: number;
  l2: number;
  base: Point;
}

export type Mode = 'IDLE' | 'SET_TARGET' | 'SET_START_EFFECTOR';

export type SimulationStatus = 'IDLE' | 'RUNNING' | 'PAUSED';

export interface TrialData {
  jointAngles: JointAngles;
  endEffector: Point;
  error: number; // Distance from end-effector to target circle boundary
}

export interface UCMData {
    jointAngles: JointAngles;
    endEffector: Point;
}

export interface VarianceData {
  vUCM: number;
  vORT: number;
  ratio: number;
}
