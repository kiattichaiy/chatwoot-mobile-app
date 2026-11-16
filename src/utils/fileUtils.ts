export const findFileSize = (bytes: number) => {
  if (bytes === 0) {
    return 0;
  }
  return bytes / (1024 * 1024);
};

/**
 * File name for display and for the local cache, taken from the last URL segment.
 * ActiveStorage URLs percent-encode the name (Thai names show as %E0%B9%83...), so decode it.
 */
export const fileNameFromUrl = (url: string) => {
  const segment = url.split(/[?#]/)[0].split('/').pop() || '';
  try {
    return decodeURIComponent(segment).replace(/[/\\]/g, '_');
  } catch {
    return segment;
  }
};
