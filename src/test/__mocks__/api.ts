// Shared mock data for tests

export const mockUser = {
  id: 'user-1',
  name: 'Test User',
  email: 'test@example.com',
  role: 'student',
  avatar: '',
  onboarded: true,
}

export const mockLabSession = {
  id: 'lab-1',
  moduleId: 'mod-1',
  scenarioOrder: 1,
  nextScenarioId: 'lab-2',
  title: 'Test Lab',
  desc: 'A test lab scenario',
  instructions: 'Follow the steps',
  type: 'terminal-lab',
  config: { steps: [{ id: 's1', instruction: 'Run ls', hint: 'ls -la', why: 'Learn listing' }] },
  xpReward: 50,
  completed: false,
  trackSlug: 'devops',
  terminalLab: true,
  state: {
    prompt: 'root@devlab:~$',
    stepIndex: 0,
    totalSteps: 1,
    currentStep: { id: 's1', instruction: 'Run ls', hint: 'ls -la' },
    completed: false,
  },
}

export const mockIncidentDetail = {
  slug: 'nginx-port-conflict',
  track: 'DevOps',
  title: 'Nginx Port Conflict',
  difficulty: 'beginner',
  timeLimit: 600,
  xpReward: 100,
  description: 'Nginx fails to start',
  totalHints: 3,
  totalChecks: 4,
  maxScore: 100,
}

export const mockStartResult = {
  attemptId: 'attempt-1',
  incident: 'nginx-port-conflict',
  started: true,
  resumed: false,
  state: {},
  commands: [],
  hintsUsed: 0,
  timeSpent: 0,
}

export const mockExecResult = {
  output: 'total 4\n-rw-r--r-- 1 root root 0 file.txt',
  checks: [
    { id: 'c1', label: 'Check 1', passed: true, score: 25, earned: 25 },
    { id: 'c2', label: 'Check 2', passed: false, score: 25, earned: 0, error: 'Not done' },
  ],
  commands: 2,
  allPassed: false,
}

export const mockFinishResult = {
  score: 85,
  qualityScore: 85,
  timeBonus: 5,
  baseScore: 80,
  hintsUsed: 1,
  checks: [
    { id: 'c1', label: 'Check 1', passed: true, score: 25, earned: 25 },
    { id: 'c2', label: 'Check 2', passed: true, score: 25, earned: 25 },
  ],
  totalChecks: 4,
  passedChecks: 3,
  xpEarned: 75,
  commands: 5,
  timeSpent: 120,
}

export const mockTrack = {
  name: 'DevOps',
  icon: '🐳',
  modules: [
    {
      id: 'mod-1',
      title: 'Module 1',
      desc: 'First module',
      order: 1,
      xpReward: 200,
      totalScenarios: 3,
      completedScenarios: 1,
      scenarios: [
        { id: 's1', title: 'Scenario 1', desc: '', order: 1, type: 'terminal-lab', xpReward: 50, completed: true, attempts: 1 },
        { id: 's2', title: 'Scenario 2', desc: '', order: 2, type: 'lesson', xpReward: 30, completed: false, attempts: 0 },
        { id: 's3', title: 'Scenario 3', desc: '', order: 3, type: 'multiple-choice', xpReward: 20, completed: false, attempts: 0 },
      ],
    },
    {
      id: 'mod-2',
      title: 'Module 2',
      desc: 'Second module',
      order: 2,
      xpReward: 300,
      totalScenarios: 2,
      completedScenarios: 0,
      scenarios: [
        { id: 's4', title: 'Scenario 4', desc: '', order: 1, type: 'exam', xpReward: 100, completed: false, attempts: 0 },
        { id: 's5', title: 'Scenario 5', desc: '', order: 2, type: 'lesson-lab', xpReward: 40, completed: false, attempts: 0 },
      ],
    },
  ],
}
