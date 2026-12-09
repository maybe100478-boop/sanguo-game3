// #ui 위에 띄우는 HTML 창 공용 틀. 바깥을 누르거나 닫기를 누르면 닫힌다.
export function openPopup(content: HTMLElement): () => void {
  const root = document.getElementById("ui")!;
  closePopup();
  const overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.addEventListener("click", e => { if (e.target === overlay) closePopup(); });
  const close = document.createElement("button");
  close.type = "button";
  close.className = "popup-close";
  close.textContent = "닫기";
  close.addEventListener("click", closePopup);
  content.append(close);
  overlay.append(content);
  root.append(overlay);
  return closePopup;
}

export function closePopup() {
  document.querySelectorAll("#ui .overlay").forEach(el => el.remove());
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
