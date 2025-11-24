import type { ArmConfig, JointAngles, Point, UCMData, TrialData, VarianceData } from './types';

// Converts radians to degrees for display/calculations if needed
export const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

// Converts degrees to radians
export const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/**
 * Calculates the position of each joint and the end effector.
 * @param angles - The joint angles in radians.
 * @param config - The arm configuration.
 * @returns An object with positions of joint1, joint2, and the end effector.
 */
export const forwardKinematics = (angles: JointAngles, config: ArmConfig) => {
  const { l1, l2, base } = config;
  const { theta1, theta2 } = angles;

  const joint1 = { ...base };

  const joint2 = {
    x: base.x + l1 * Math.cos(theta1),
    y: base.y + l1 * Math.sin(theta1),
  };

  const endEffector = {
    x: joint2.x + l2 * Math.cos(theta1 + theta2),
    y: joint2.y + l2 * Math.sin(theta1 + theta2),
  };

  return { joint1, joint2, endEffector };
};

/**
 * Calculates joint angles for a given end effector position.
 * Returns one of two possible solutions (elbow up/close).
 * @param endEffectorPosition - The target x, y for the end effector.
 * @param config - The arm configuration.
 * @returns The joint angles in radians, or null if the position is unreachable.
 */
export const inverseKinematics = (endEffectorPosition: Point, config: ArmConfig): JointAngles | null => {
  const { l1, l2, base } = config;

  const dx = endEffectorPosition.x - base.x;
  const dy = endEffectorPosition.y - base.y;

  const distSq = dx * dx + dy * dy;

  const denom = 2 * l1 * l2;
  if (denom === 0) return null;

  const cosTheta2 = (distSq - l1 * l1 - l2 * l2) / denom;

  // Check if the point is reachable
  if (cosTheta2 < -1 || cosTheta2 > 1) {
    return null;
  }

  // Calculate theta2 (elbow up solution)
  const theta2 = -Math.acos(cosTheta2);
  
  const sinTheta2 = Math.sin(theta2);
  const cosTheta2_from_theta2 = Math.cos(theta2);
  
  const theta1 = Math.atan2(dy, dx) - Math.atan2(l2 * sinTheta2, l1 + l2 * cosTheta2_from_theta2);

  if (isNaN(theta1) || isNaN(theta2)) {
    return null;
  }

  return { theta1, theta2 };
};


/**
 * [DEPRECATED - Replaced by calculateUCMForCircleBoundary]
 * Calculates a set of joint angle configurations that place the end effector
 * on the targetX line, forming the Uncontrolled Manifold (UCM).
 */
export const calculateUCMForLineTask = (targetX: number, config: ArmConfig): UCMData[] => {
  const ucmPoints: UCMData[] = [];
  const { l1, l2, base } = config;
  for (let d1 = 0; d1 < 360; d1 += 1) {
    const theta1 = toRadians(d1);
    const x_from_base = targetX - base.x;
    const acos_arg = (x_from_base - l1 * Math.cos(theta1)) / l2;
    if (Math.abs(acos_arg) <= 1) {
      const theta1_plus_theta2_sol1 = Math.acos(acos_arg);
      const theta2_sol1 = theta1_plus_theta2_sol1 - theta1;
      const jointAngles1: JointAngles = { theta1, theta2: theta2_sol1 };
      const { endEffector: endEffector1 } = forwardKinematics(jointAngles1, config);
      ucmPoints.push({ jointAngles: jointAngles1, endEffector: endEffector1 });
      const theta1_plus_theta2_sol2 = -Math.acos(acos_arg);
      const theta2_sol2 = theta1_plus_theta2_sol2 - theta1;
      const jointAngles2: JointAngles = { theta1, theta2: theta2_sol2 };
      const { endEffector: endEffector2 } = forwardKinematics(jointAngles2, config);
      ucmPoints.push({ jointAngles: jointAngles2, endEffector: endEffector2 });
    }
  }
  return ucmPoints.sort((a,b) => a.jointAngles.theta1 - b.jointAngles.theta1);
};


/**
 * Calculates a set of joint angle configurations that place the end effector
 * on the boundary of a target circle, forming the Uncontrolled Manifold (UCM).
 */
export const calculateUCMForCircleBoundary = (target: Point, radius: number, config: ArmConfig): UCMData[] => {
    const ucmPoints: UCMData[] = [];
    const { l1, l2, base } = config;

    for (let d1 = 0; d1 < 360; d1 += 1) {
        const theta1 = toRadians(d1);
        const joint2 = {
            x: base.x + l1 * Math.cos(theta1),
            y: base.y + l1 * Math.sin(theta1),
        };

        const d_sq = (target.x - joint2.x)**2 + (target.y - joint2.y)**2;
        const d = Math.sqrt(d_sq);

        if (d > l2 + radius || d < Math.abs(l2 - radius) || d === 0) {
            continue; // No solution or concentric circles
        }

        const a = (l2*l2 - radius*radius + d_sq) / (2 * d);
        const h = Math.sqrt(Math.max(0, l2*l2 - a*a));

        const x2 = joint2.x + a * (target.x - joint2.x) / d;
        const y2 = joint2.y + a * (target.y - joint2.y) / d;

        // Solution 1 (from two-circle intersection formula)
        const endEffector1 = {
            x: x2 + h * (target.y - joint2.y) / d,
            y: y2 - h * (target.x - joint2.x) / d,
        };
        const angle1 = Math.atan2(endEffector1.y - joint2.y, endEffector1.x - joint2.x);
        const theta2_sol1 = angle1 - theta1;
        ucmPoints.push({ jointAngles: { theta1, theta2: theta2_sol1 }, endEffector: endEffector1 });

        if (h > 1e-6) { // If h is very close to 0, there is only one solution
            // Solution 2
            const endEffector2 = {
                x: x2 - h * (target.y - joint2.y) / d,
                y: y2 + h * (target.x - joint2.x) / d,
            };
            const angle2 = Math.atan2(endEffector2.y - joint2.y, endEffector2.x - joint2.x);
            const theta2_sol2 = angle2 - theta1;
            ucmPoints.push({ jointAngles: { theta1, theta2: theta2_sol2 }, endEffector: endEffector2 });
        }
    }
    return ucmPoints.sort((a,b) => a.jointAngles.theta1 - b.jointAngles.theta1);
};

/**
 * Finds the point on the UCM that is closest in joint space to a given set of angles.
 * @param startAngles - The reference angles.
 * @param ucm - The array of UCM data points.
 * @returns The JointAngles of the closest point on the UCM, or null if UCM is empty.
 */
export const findClosestUCMPoint = (startAngles: JointAngles, ucm: UCMData[]): JointAngles | null => {
    if (ucm.length === 0) return null;

    let closestPoint: JointAngles = ucm[0].jointAngles;
    let min_dist_sq = Infinity;

    ucm.forEach(p => {
        const dist_sq = (p.jointAngles.theta1 - startAngles.theta1)**2 + (p.jointAngles.theta2 - startAngles.theta2)**2;
        if (dist_sq < min_dist_sq) {
            min_dist_sq = dist_sq;
            closestPoint = p.jointAngles;
        }
    });
    
    return closestPoint;
}

const findClosestUCMPointIndex = (startAngles: JointAngles, ucm: UCMData[]): number => {
    if (ucm.length === 0) return -1;
    let closestIndex = -1;
    let min_dist_sq = Infinity;
    ucm.forEach((p, index) => {
        const dist_sq = (p.jointAngles.theta1 - startAngles.theta1)**2 + (p.jointAngles.theta2 - startAngles.theta2)**2;
        if (dist_sq < min_dist_sq) {
            min_dist_sq = dist_sq;
            closestIndex = index;
        }
    });
    return closestIndex;
}


const getUCMDirections = (center: JointAngles, ucm: UCMData[]) => {
    if (ucm.length < 2) return null;
    
    // Find the point on the UCM closest to the center point
    const closestIndex = findClosestUCMPointIndex(center, ucm);

    if (closestIndex === -1) return null;

    // Use adjacent points to calculate the tangent (UCM direction)
    const p1 = ucm[Math.max(0, closestIndex - 5)]?.jointAngles;
    const p2 = ucm[Math.min(ucm.length - 1, closestIndex + 5)]?.jointAngles;
    
    if (!p1 || !p2 || (p1 === p2)) return null;

    const tangent = {
        theta1: p2.theta1 - p1.theta1,
        theta2: p2.theta2 - p1.theta2
    };
    const mag = Math.sqrt(tangent.theta1 ** 2 + tangent.theta2 ** 2);
    if(mag === 0) return null;
    
    const ucmDirection = { theta1: tangent.theta1 / mag, theta2: tangent.theta2 / mag };
    const orthogonalDirection = { theta1: -ucmDirection.theta2, theta2: ucmDirection.theta1 };
    
    return { ucmDirection, orthogonalDirection };
}


/**
 * Generates simulated trial data around a central point on the UCM.
 */
export const generateTrialData = (
    center: JointAngles, 
    ucm: UCMData[], 
    ucm_std_dev: number, 
    ortho_std_dev: number, 
    numTrials: number, 
    armConfig: ArmConfig,
    target: Point,
    targetRadius: number
): TrialData[] => {
    if (ucm.length < 2) return [];

    const trials: TrialData[] = [];

    const centerIndex = findClosestUCMPointIndex(center, ucm);
    if (centerIndex === -1) return [];

    // The UCM is sampled at approx 1-degree intervals for theta1.
    // The number of array indices corresponding to 1 radian is 180 / PI.
    const indicesPerRadian = 180 / Math.PI;
    
    for (let i = 0; i < numTrials; i++) {
        // Using Gaussian-like distribution with Box-Muller transform for more realistic noise
        const u1 = Math.random();
        const u2 = Math.random();
        const rand_std_normal_1 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
        const rand_std_normal_2 = Math.sqrt(-2.0 * Math.log(u1)) * Math.sin(2.0 * Math.PI * u2);

        const ucm_noise = rand_std_normal_1 * ucm_std_dev; // A deviation in radians
        const ortho_noise = rand_std_normal_2 * ortho_std_dev; // A deviation in radians
        
        // Step 1: "Good" variability: move along the UCM curve.
        const indexOffset = Math.round(ucm_noise * indicesPerRadian);
        const ucmPointIndex = Math.max(0, Math.min(ucm.length - 1, centerIndex + indexOffset));
        const ucmPointAngles = ucm[ucmPointIndex].jointAngles;
        
        // Start with the point on the UCM.
        let trialAngles = ucmPointAngles;

        // Step 2: "Bad" variability: find the local orthogonal direction and apply noise.
        // This is only necessary if there's orthogonal noise to apply.
        if (Math.abs(ortho_noise) > 1e-9) {
            const localDirections = getUCMDirections(ucmPointAngles, ucm);
            if (localDirections) {
                trialAngles = {
                    theta1: ucmPointAngles.theta1 + ortho_noise * localDirections.orthogonalDirection.theta1,
                    theta2: ucmPointAngles.theta2 + ortho_noise * localDirections.orthogonalDirection.theta2,
                };
            }
        }

        const { endEffector } = forwardKinematics(trialAngles, armConfig);

        const distFromTargetCenter = Math.sqrt((endEffector.x - target.x)**2 + (endEffector.y - target.y)**2);
        const error = Math.abs(distFromTargetCenter - targetRadius);

        trials.push({ jointAngles: trialAngles, endEffector, error });
    }

    return trials;
}

/**
 * Calculates the variance along the UCM and orthogonal to it.
 */
export const calculateVariances = (trials: TrialData[], ucm: UCMData[], center: JointAngles): VarianceData | null => {
    if (trials.length === 0) return null;

    const directions = getUCMDirections(center, ucm);
    if (!directions) return null;

    const { ucmDirection, orthogonalDirection } = directions;

    const projUCM: number[] = [];
    const projORT: number[] = [];

    for (const trial of trials) {
        const dev_theta1 = trial.jointAngles.theta1 - center.theta1;
        const dev_theta2 = trial.jointAngles.theta2 - center.theta2;

        // Dot product to project deviation onto UCM and ORT vectors
        projUCM.push(dev_theta1 * ucmDirection.theta1 + dev_theta2 * ucmDirection.theta2);
        projORT.push(dev_theta1 * orthogonalDirection.theta1 + dev_theta2 * orthogonalDirection.theta2);
    }
    
    const calculateVariance = (arr: number[]) => {
        if (arr.length < 2) return 0;
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        return arr.reduce((acc, val) => acc + (val - mean) ** 2, 0) / (arr.length -1);
    };
    
    const vUCM = calculateVariance(projUCM);
    const vORT = calculateVariance(projORT);

    return {
        vUCM,
        vORT,
        ratio: vORT > 0 ? vUCM / vORT : Infinity
    };
}