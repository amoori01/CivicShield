export function showMessage(element, message) {
  if (element) element.textContent = message;
}

export function makeText(tag, value) {
  const element = document.createElement(tag);
  element.textContent = value ?? '';
  return element;
}
