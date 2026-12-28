/** Settings index consistently starts with appearance controls. */
import { redirect } from 'next/navigation';

export default function SettingsIndex() {
  redirect('/settings/appearance');
}
