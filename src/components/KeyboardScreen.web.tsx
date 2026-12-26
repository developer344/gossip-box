import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollView, ScrollViewInstance, ScrollViewProps, View } from 'react-native';
import { SMALLEST_KEYBOARD } from '../lib/useKeyboardOpen.web';

/** Space kept under the field, so the button below it stays in view too. */
const ROOM_BELOW = 90;

/**
 The browser version of KeyboardScreen. A phone's keyboard covers the page
 without resizing it, and react-native-web's Keyboard never reports it, so this
 reads the part of the page that is really visible from window.visualViewport.
*/
export function KeyboardScreen({ children, ...props }: ScrollViewProps) {
  const scroll = useRef<ScrollViewInstance>(null);
  const keyboardOpen = useRef(false);
  const [covered, setCovered] = useState(0);

  const reveal = useCallback(() => {
    const view = window.visualViewport;
    const page = scroll.current?.getNativeScrollRef() as unknown as HTMLElement | null | undefined;
    const field = document.activeElement;
    if (!keyboardOpen.current || !view || !page || !field?.matches('input, textarea') || !page.contains(field)) return;
    const box = field.getBoundingClientRect();
    const top = Math.max(page.getBoundingClientRect().top, view.offsetTop);
    const hiddenBy = box.bottom + ROOM_BELOW - (view.offsetTop + view.height);
    // Never push the top of the field off the screen to make that room.
    const distance = Math.min(hiddenBy, box.top - top);
    if (distance > 1) page.scrollTop += distance;
  }, []);

  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const update = () => {
      if (view.scale > 1.01) return; // pinch-zoomed, not a keyboard
      const pageHeight = document.documentElement.clientHeight;
      const wasOpen = keyboardOpen.current;
      keyboardOpen.current = pageHeight - view.height > SMALLEST_KEYBOARD;
      setCovered(keyboardOpen.current ? Math.max(0, Math.round(pageHeight - view.height - view.offsetTop)) : 0);
      // iOS can leave the page shifted up after the keyboard closes.
      if (wasOpen && !keyboardOpen.current) window.scrollTo(0, 0);
    };
    update();
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    document.addEventListener('focusin', reveal); // moving to another field with the keyboard already open
    return () => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
      document.removeEventListener('focusin', reveal);
    };
  }, [reveal]);

  // Once the page has made room for the keyboard there is somewhere to scroll to.
  useLayoutEffect(reveal, [covered, reveal]);

  return (
    <View style={{ flex: 1, paddingBottom: covered }}>
      <ScrollView keyboardShouldPersistTaps="handled" {...props} ref={scroll} onContentSizeChange={reveal}>
        {children}
      </ScrollView>
    </View>
  );
}
