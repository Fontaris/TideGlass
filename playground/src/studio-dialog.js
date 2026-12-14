import { transientGlass } from "./studio-surface.js";
import "./studio-dialog.css";

export function setupStudioDialog(dialog, dismiss) {
  const lens = transientGlass(dialog);
  dismiss.onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    if (!dialog.open) lens.hide();
  });
  return (kit) => {
    dialog.showModal();
    lens.show(kit);
  };
}
