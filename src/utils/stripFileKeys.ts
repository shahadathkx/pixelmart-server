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
      .filter(([key]) => {
        const normalizedKey = key.toLowerCase().replace(/[-_]/g, '');
        return !(
          normalizedKey === 'filekey' ||
          normalizedKey === 'token' ||
          /password|secret|apikey|servicekey|accesstoken|refreshtoken/.test(normalizedKey)
        );
      })
      .map(([key, child]) => [key, stripFileKeys(child)])
  );
}
