import React, { useMemo } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { TrialData, UCMData, JointAngles } from '../types';
import { toDegrees } from '../utils/kinematics';

interface JointSpacePlotProps {
  ucmData: UCMData[];
  trialData: TrialData[];
  currentTrial: number;
  ucmGoalAngles: JointAngles | null;
}

const HIT_THRESHOLD = 5; // pixels of error

export const JointSpacePlot: React.FC<JointSpacePlotProps> = ({ ucmData, trialData, currentTrial, ucmGoalAngles }) => {
  const formattedUCM = ucmData.map(d => ({
    theta1: toDegrees(d.jointAngles.theta1),
    theta2: toDegrees(d.jointAngles.theta2),
  }));

  const { hitTrials, missTrials } = useMemo(() => {
    const hits: any[] = [];
    const misses: any[] = [];
    trialData.forEach(d => {
      const point = {
        theta1: toDegrees(d.jointAngles.theta1),
        theta2: toDegrees(d.jointAngles.theta2),
      };
      if (d.error <= HIT_THRESHOLD) {
        hits.push(point);
      } else {
        misses.push(point);
      }
    });
    return { hitTrials: hits, missTrials: misses };
  }, [trialData]);


  const currentTrialPoint = trialData.length > 0 ? [{
    theta1: toDegrees(trialData[currentTrial].jointAngles.theta1),
    theta2: toDegrees(trialData[currentTrial].jointAngles.theta2),
  }] : [];

  const ucmGoalPoint = ucmGoalAngles ? [{
    theta1: toDegrees(ucmGoalAngles.theta1),
    theta2: toDegrees(ucmGoalAngles.theta2),
  }] : [];

  return (
    <div className="w-full h-full bg-gray-800 rounded-lg shadow-inner p-4 flex flex-col min-h-[300px]">
      <div className="flex items-center mb-2">
         <h3 className="text-lg font-bold text-cyan-400">Joint Space</h3>
      </div>
      <p className="text-sm text-gray-400 mb-4">
        The blue line is the Uncontrolled Manifold (UCM): all joint angles that achieve the task goal. Dots are simulated trials, color-coded by success.
      </p>
      <div className="flex-grow w-full h-full">
        <ResponsiveContainer>
          <ScatterChart
            margin={{ top: 20, right: 30, bottom: 20, left: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#4a5568" />
            <XAxis
              type="number"
              dataKey="theta1"
              name="θ1 (Shoulder)"
              unit="°"
              stroke="#a0aec0"
              domain={[0, 360]}
              ticks={[0, 90, 180, 270, 360]}
            />
            <YAxis
              type="number"
              dataKey="theta2"
              name="θ2 (Elbow)"
              unit="°"
              stroke="#a0aec0"
              domain={[-180, 180]}
              ticks={[-180, -90, 0, 90, 180]}
            />
            <ZAxis type="number" range={[1, 100]} />
            <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                contentStyle={{ backgroundColor: '#1a202c', border: '1px solid #4a5568' }}
                labelStyle={{ color: '#e2e8f0' }}
            />
            <Legend wrapperStyle={{paddingTop: '20px'}}/>
            <Scatter
              name="UCM"
              data={formattedUCM}
              line={{ stroke: '#38bdf8', strokeWidth: 2 }}
              shape={() => null}
              isAnimationActive={false}
              legendType="line"
            />
            <Scatter
              name="Misses"
              data={missTrials}
              fill="#ef4444" // red-500
              shape="circle"
              isAnimationActive={false}
            />
             <Scatter
              name="Hits"
              data={hitTrials}
              fill="#facc15" // yellow-400
              shape="circle"
              isAnimationActive={false}
            />
            <Scatter
              name="Goal on UCM"
              data={ucmGoalPoint}
              fill="#34d399" // green-400
              shape="diamond"
              isAnimationActive={false}
              legendType="diamond"
              zRange={[80, 80]}
            />
             <Scatter
              name="Current Trial"
              data={currentTrialPoint}
              fill="white"
              stroke={trialData[currentTrial]?.error <= HIT_THRESHOLD ? '#facc15' : '#ef4444'}
              strokeWidth={2}
              shape="star"
              isAnimationActive={false}
              legendType="star"
              zRange={[100, 100]}
            />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};