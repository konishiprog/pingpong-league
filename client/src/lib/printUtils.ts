export function openAndPrintPdf(url: string) {
  const newWindow = window.open(url, "_blank");
  if (!newWindow) return false;
  newWindow.onload = () => newWindow.print();
  return true;
}
