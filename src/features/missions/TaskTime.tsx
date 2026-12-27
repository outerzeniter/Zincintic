
import { MOST_TASK_MINUTES, TIME_STEP } from '../../game/save/save.ts';
import { TimeSlider } from '../study/TimeSlider';

export function TaskTime({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  return (
    <TimeSlider
      small
      label="Needs about"
      minutes={minutes}
      min={TIME_STEP}
      max={MOST_TASK_MINUTES}
      step={TIME_STEP}
      onChange={onChange}
    />
  );
}
