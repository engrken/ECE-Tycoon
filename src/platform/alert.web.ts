// react-native-web ships Alert as a no-op, which would silently swallow confirmations.
type Button = { text?: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };

export const Alert = {
  alert(title: string, message = '', buttons: Button[] = []) {
    const text = message ? `${title}\n\n${message}` : title;
    const actions = buttons.filter(button => button.style !== 'cancel');
    if (!actions.length) { window.alert(text); return; }
    for (const action of actions) {
      if (window.confirm(`${text}\n\n${action.text || 'OK'}?`)) { action.onPress?.(); return; }
    }
    buttons.find(button => button.style === 'cancel')?.onPress?.();
  }
};
