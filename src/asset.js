export const asset = (file) => window.museumFiles?.[file] ?? new URL(file, document.baseURI).href;
