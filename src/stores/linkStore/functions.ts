export const isValidLink = (link: string, hostname: string): boolean => {
  try {
    const parsedUrl = new URL(link);
    return parsedUrl.hostname === hostname;
  } catch {
    return false;
  }
};
