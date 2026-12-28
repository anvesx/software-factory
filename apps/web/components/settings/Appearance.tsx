/** Browser-local appearance controls without a backend preference API. */
import { Choices } from './Choices';
import { LocalChoices } from './LocalChoices';

export function Appearance() {
  return (
    <>
      <h1>Appearance</h1>
      <h2>Theme</h2>
      <Choices />
      <LocalChoices />
    </>
  );
}
