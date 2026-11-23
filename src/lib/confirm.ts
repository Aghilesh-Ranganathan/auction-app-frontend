import { create } from 'zustand';

/** One in-app dialog at a time, rendered by `<DialogHost />` (mounted in AppProviders). */
export interface DialogRequest {
  title: string;
  message?: string;
  confirmLabel: string;
  /** `null` hides the cancel button (plain notice). */
  cancelLabel: string | null;
  destructive?: boolean;
  onConfirm?: () => void;
}

interface DialogState {
  dialog: DialogRequest | null;
  show: (d: DialogRequest) => void;
  close: () => void;
}

export const useDialog = create<DialogState>((set) => ({
  dialog: null,
  show: (dialog) => set({ dialog }),
  close: () => set({ dialog: null }),
}));

/**
 * Ask the user to confirm an action. Same look on web, iOS and Android
 * (replaces the browser's native `window.confirm` box).
 * Pass `{ destructive: true }` for irreversible or sign-out style actions to get a red button.
 */
export function confirm(
  title: string,
  message: string,
  onYes: () => void,
  yesLabel = 'Confirm',
  options: { destructive?: boolean; cancelLabel?: string } = {},
) {
  useDialog.getState().show({
    title,
    message: message || undefined,
    confirmLabel: yesLabel,
    cancelLabel: options.cancelLabel ?? 'Cancel',
    destructive: options.destructive,
    onConfirm: onYes,
  });
}

/** Informational message with a single OK button. */
export function notify(title: string, message?: string) {
  useDialog.getState().show({ title, message, confirmLabel: 'OK', cancelLabel: null });
}
