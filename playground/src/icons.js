export const paths = {
  external: "M14 4h6v6m0-6-10 10m0-9H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-10 4v-5m0-3v.1",
  back: "m15 5-7 7 7 7",
  copy: "M9 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Zm7-4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 1 1.73",
  check: "m5 12 5 5 10-10",
  mail: "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm-2 2 9 6 9-6",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2",
  letters: "M2 19 7.5 5 13 19M4 14h7m5-3q6-3 6 2v6m0-5c-9-1-7 8 0 4",
  tune: "M3 7h3m6 0h9M3 17h9m6 0h3M6 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0Zm6 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z",
  home: "m3 10 9-7 9 7v10H15v-6H9v6H3Z",
  compass: "M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0Zm-6-4-2.5 5.5L8 16l2.5-5.5Z",
  heart: "M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6Z",
  chat: "M4 18a9.5 8.5 0 1 1 4 2L3 21Zm4-7h.1m4 0h.1m4 0h.1",
  profile: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0Z",
  sort: "M4 6h16M4 12h11M4 18h6",
  layout: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  panel: "M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM9 4v16",
  search: "M17.5 10.5a7 7 0 1 0-14 0 7 7 0 0 0 14 0Zm-2 5 5 5",
  code: "m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16",
  book: "M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1Zm0 0v14",
  map: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15",
  reset: "M3 4v6h6M3.4 10A9 9 0 1 1 5 18",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  close: "m6 6 12 12M18 6 6 18",
  focus: "M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5",
  restore: "M9 4v5H4M20 9h-5V4M4 15h5v5M15 20v-5h5",
  pause: "M9 6v12m6-12v12",
  play: "M8 5v14l11-7Z",
};
export function fillIcons() {
  for (const node of document.querySelectorAll("[data-icon]"))
    node.insertAdjacentHTML("afterbegin", icon(node.dataset.icon));
}
export function icon(name, path = paths[name]) {
  return (
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    path +
    '"/></svg>'
  );
}
