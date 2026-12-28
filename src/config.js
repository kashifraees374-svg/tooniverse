// Pages builds are intentionally guest-only; full deployments serve API and UI together.
export const staticMode = import.meta.env.VITE_STATIC_MODE === true;
export const artUrl = (path) =>
  import.meta.env.BASE_URL + path.replace(/^\//, "");
