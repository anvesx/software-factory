/** Public sign-in screen. The backend sends people here with a cause when it turned them away. */
import { SignInCard } from '@/components/signin/SignInCard';

type Props = { searchParams: Promise<{ denied?: string | string[] }> };

export default async function SignInPage({ searchParams }: Props) {
  const { denied } = await searchParams;
  return <SignInCard denied={[denied].flat()[0] ?? null} />;
}
