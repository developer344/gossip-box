import { useHeaderHeight } from 'expo-router/react-navigation';
import { useCallback, useEffect, useRef } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, ScrollViewInstance, ScrollViewProps, TextInput } from 'react-native';

/** Space kept under the field, so the button below it stays in view too. */
const ROOM_BELOW = 90;

/**
 A scrolling page that keeps the field you're typing in above the keyboard.
 iOS insets the ScrollView natively; Android is edge-to-edge, so the window
 doesn't resize and the page needs padding instead.
*/
export function KeyboardScreen({ children, ...props }: ScrollViewProps) {
  const headerHeight = useHeaderHeight();
  const scroll = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);

  const reveal = useCallback(() => {
    const keyboard = Keyboard.metrics();
    const input = TextInput.State.currentlyFocusedInput();
    if (!keyboard || !input || !Keyboard.isVisible()) return;
    scroll.current?.getNativeScrollRef()?.measureInWindow((_sx, top, _sw, height) => {
      input.measureInWindow((_x, y, _w, h) => {
        const visibleBottom = Math.min(top + height, keyboard.screenY);
        const hiddenBy = y + h + ROOM_BELOW - visibleBottom;
        // Never push the top of the field off the screen to make that room.
        const distance = Math.min(hiddenBy, y - top);
        if (distance > 1) scroll.current?.scrollTo({ y: offset.current + distance, animated: true });
      });
    });
  }, []);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', reveal);
    return () => sub.remove();
  }, [reveal]);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior="padding"
      enabled={Platform.OS === 'android'}
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        {...props}
        ref={scroll}
        automaticallyAdjustKeyboardInsets
        scrollEventThrottle={16}
        onScroll={(e) => {
          offset.current = e.nativeEvent.contentOffset.y;
        }}
        onLayout={reveal} // the page got shorter because the keyboard opened
        onContentSizeChange={reveal} // a multiline field grew while typing
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
