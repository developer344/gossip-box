import { Collect } from '../../../../components/box/Collect';
import { Reveal } from '../../../../components/box/Reveal';
import { useCurrentBox } from '../../../../lib/currentBox';

/** The box itself: fill it during the day, read it out together at night. */
export default function BoxScreen() {
  const { box } = useCurrentBox();
  return box.status === 'collecting' ? <Collect /> : <Reveal />;
}
