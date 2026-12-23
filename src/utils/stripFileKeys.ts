export function stripFileKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripFileKeys);
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }

  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== 'fileKey')
      .map(([key, child]) => [key, stripFileKeys(child)])
  );
}
