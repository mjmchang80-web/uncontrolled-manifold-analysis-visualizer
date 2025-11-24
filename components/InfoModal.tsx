
import React from 'react';
import { CloseIcon } from './icons';

interface InfoModalProps {
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full p-6 border border-gray-700 relative text-gray-300" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
          <CloseIcon />
        </button>
        <h2 className="text-2xl font-bold text-cyan-400 mb-4">What is Uncontrolled Manifold (UCM) Analysis?</h2>
        <div className="space-y-4 text-base">
          <p>UCM analysis is a tool used in motor control to understand how the brain handles <strong className="text-cyan-300">redundancy</strong>. A task is redundant when there are more ways to move our joints than are strictly necessary to complete the task.</p>
          <p>For this 2-link arm, the task is to place the fingertip on the boundary of the circular <strong className="text-rose-400">Task Goal</strong>. There are infinite combinations of shoulder (θ1) and elbow (θ2) angles that can achieve this. The collection of all these "successful" joint combinations forms the <strong className="text-sky-400">Uncontrolled Manifold (UCM)</strong>, shown as the blue line in the Joint Space plot.</p>
          <p>The UCM hypothesis suggests that the brain doesn't try to find one "perfect" solution. Instead, it allows for variability, as long as that variability doesn't mess up the task goal. We can separate variability into two types:</p>
          <ul className="list-disc list-inside space-y-2 pl-4">
            <li><strong className="text-green-400">"Good" Variability (V_UCM):</strong> Joint movements <em className="text-gray-400">along</em> the UCM. This variability changes the arm's posture but keeps the fingertip on the target. The brain "doesn't care" about this, so it's "uncontrolled."</li>
            <li><strong className="text-red-400">"Bad" Variability (V_ORT):</strong> Joint movements <em className="text-gray-400">orthogonal (perpendicular)</em> to the UCM. This variability moves the fingertip <em className="text-gray-400">off</em> the target, causing errors. The brain actively tries to minimize this.</li>
          </ul>
          <p>A key finding is that for skilled movements, the ratio <strong className="text-cyan-300">V_UCM / V_ORT</strong> is much greater than 1. This shows that the control system intelligently channels noise into dimensions that don't affect task performance. In the Joint Space plot, trials that successfully land on the target are <strong className="text-yellow-400">yellow ("Hits")</strong>, while those that do not are <strong className="text-red-500">red ("Misses")</strong>.</p>
          <div className="bg-gray-900/50 p-4 rounded-md">
            <h4 className="font-bold text-cyan-300 mb-2">How to use the controls:</h4>
            <ol className="list-decimal list-inside space-y-2">
                <li><strong className="text-gray-100">Total Joint Variability:</strong> Controls the overall amount of "noise" in the motor system. Low values mean precise, repeatable movements. High values mean a wide range of different movements are attempted.</li>
                <li><strong className="text-gray-100">Variability Distribution:</strong> Controls *how* the total noise is structured.
                    <ul className="list-disc list-inside pl-6 mt-1">
                        <li>Slide it towards <strong className="text-green-400">"Good"</strong> to see high accuracy, even with high total variability (the arm uses different postures but always hits the target).</li>
                        <li>Slide it towards <strong className="text-red-400">"Bad"</strong> to see frequent misses and task errors.</li>
                    </ul>
                </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
