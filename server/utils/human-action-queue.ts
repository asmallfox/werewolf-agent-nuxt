export const humanActionQueue = new Map<
  string,
  {
    resolve: Function;
    reject: Function;
    timestamp: number;
  }
>();
