export const isValidUrl = (url: string, hostname: string): boolean => {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.hostname === hostname;
  } catch {
    return false;
  }
};
