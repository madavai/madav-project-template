// The starter's example. The first real step of the build replaces it.
export function greeting(name: string): string {
  const who = name.trim();
  return who ? `Hello, ${who}.` : 'Hello.';
}
