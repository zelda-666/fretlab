export function go(id: number, arg: string | number = "") {
  location.hash = id + "/" + arg;
  window.dispatchEvent(new Event("closeNav"));
}
