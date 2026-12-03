export const urlSeen = (url: string, validUrls: string[], hostname: string): boolean => {
  try {
    if (isValidUrl(url, hostname) && !validUrls.includes(url)) {
      validUrls.push(url);
      return true;
    }
  } catch {
    console.error("Invalid URL, does not belong to the allowed domain:", url);
  }
  return false;
};

export const isValidUrl = (url: string, hostname: string): boolean => {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.hostname === hostname;
  } catch {
    return false;
  }
};
