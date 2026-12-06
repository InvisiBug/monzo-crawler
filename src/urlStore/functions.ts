// TODO: add different error types for "not in domain", "already seen" and "bad url"
export const urlSeen = (urlPool: string[] | Set<string>, url: string, hostname: string): boolean => {
  try {
    if (!isValidUrl(url, hostname)) return false;

    if (urlPool instanceof Set) {
      if (urlPool.has(url)) return false;
      urlPool.add(url);
    } else {
      if (urlPool.includes(url)) return false;
      urlPool.push(url);
    }

    return true;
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
