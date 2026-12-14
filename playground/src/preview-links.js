export function previewKit() {
  return new URLSearchParams(location.search).get("kit") === "vue" ? "vue" : "react";
}

export function updatePreviewLinks(change) {
  for (const link of document.querySelectorAll("a[data-preview]")) {
    const url = new URL(link.href);
    change(url);
    link.href = url.href;
  }
}

export function linkKit(kit) {
  updatePreviewLinks((url) => url.searchParams.set("kit", kit));
}
