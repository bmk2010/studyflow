export const DEFAULT_SETTINGS = {
  dailyGoalMinutes: 120,
  weeklyGoalMinutes: 600,
  monthlyGoalMinutes: 2400,
  pomodoroFocus: 25,
  pomodoroBreak: 5,
  pomodoroLongBreak: 15,
  longBreakInterval: 4,
  autoStartNext: true,
  soundEnabled: true,
  countdownPresets: [15, 30, 45, 60],
}

export const PRIORITIES = [
  { value: 'high', label: 'High', color: '#FF7A8A' },
  { value: 'medium', label: 'Medium', color: '#FFC061' },
  { value: 'low', label: 'Low', color: '#62B6FF' },
]

export const TIMER_MODES = [
  { value: 'stopwatch', label: 'Stopwatch', hint: 'Count up freely' },
  { value: 'pomodoro', label: 'Pomodoro', hint: 'Focus + break cycles' },
  { value: 'countdown', label: 'Countdown', hint: 'Custom study length' },
]
