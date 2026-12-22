const setOpen = (isOpen: boolean) => document.querySelectorAll("dialog").forEach((dialog) => (dialog.open = isOpen));

/**
 * The tests' DOM has the dialog element, but not what opens and closes it. This is enough for one at a time; a real
 * browser has to check the rest.
 */
export const stubDialog = () =>
  Object.assign(HTMLDialogElement.prototype, { showModal: () => setOpen(true), close: () => setOpen(false) });
