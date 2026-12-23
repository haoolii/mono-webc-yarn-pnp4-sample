export function createRequest<R extends string>(reason: R) {
  return { reason, requestId: crypto.randomUUID() };
}

/** Each host owns a tracker; only its newest request may update state. */
export function createRequestTracker() {
  let latest: string | undefined;
  return {
    begin(request: { requestId: string }) {
      latest = request.requestId;
    },
    isCurrent(request: { requestId: string }) {
      return latest === request.requestId;
    },
  };
}
