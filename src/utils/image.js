export const optimizeImage = (url, width = 900) => {
  if (!url || !url.includes("/upload/")) return url;
  if (/\.gif($|\?)/i.test(url)) return url; // leave GIFs untouched
  if (/\/upload\/[^/]*(w_|f_|q_)/.test(url)) return url; // already transformed
  return url.replace("/upload/", `/upload/w_${width},q_auto,f_auto/`);
};
