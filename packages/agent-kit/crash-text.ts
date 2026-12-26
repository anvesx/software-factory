/** Picks out of a crashed program's output what a person needs: the error line, then the end. */
const LENGTH = 500;
/** Such as `TypeError [CODE]: words` from Node, or `module.ApiError: words` from Python. */
const ERROR_LINE = /^[\w.]*(Error|Exception)\b[^:]*: /;

export function crashText(output: string): string {
  const end = output.slice(-LENGTH);
  const error = output.split('\n').findLast((line) => ERROR_LINE.test(line));
  return error ? `${error.slice(0, LENGTH)}\n${end}` : end;
}
