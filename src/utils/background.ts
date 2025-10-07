export function forwardMessage(type: string, data: any) {
  window.postMessage({
    source: 'deezer-enhancer',
    type,
    payload: data,
  }, '*');
}
