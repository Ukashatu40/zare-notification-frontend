/** Storage can throw (private mode, blocked site data). Every access is guarded. */
function guard<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export const session = {
  get: (k: string) => guard(() => sessionStorage.getItem(k), null),
  set: (k: string, v: string) => guard(() => sessionStorage.setItem(k, v), undefined),
  remove: (k: string) => guard(() => sessionStorage.removeItem(k), undefined),
};

export const local = {
  get: (k: string) => guard(() => localStorage.getItem(k), null),
  set: (k: string, v: string) => guard(() => localStorage.setItem(k, v), undefined),
  remove: (k: string) => guard(() => localStorage.removeItem(k), undefined),
};
