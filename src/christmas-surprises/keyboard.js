// Palabras secretas escritas con el teclado y el código Konami.
const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];

export function listenForSecretWords(words, onKonami) {
  let typed = "";
  let keys = [];
  document.addEventListener("keydown", (event) => {
    const target = event.target;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (target instanceof HTMLElement && (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName))) return;
    const key = event.key.toLowerCase();
    keys = [...keys, key].slice(-KONAMI.length);
    if (keys.join() === KONAMI.join()) {
      keys = [];
      onKonami();
    }
    if (key.length !== 1) return;
    typed = (typed + key.normalize("NFD").replace(/[̀-ͯ]/g, "")).slice(-24);
    for (const [word, action] of Object.entries(words)) {
      if (typed.endsWith(word)) {
        typed = "";
        action();
      }
    }
  });
}
