import { redirect } from 'next/navigation';

// The old onboarding's address. That flow was retired on 12 Dec 2026 (owner, answer app-retire-old); old links still land on the new one.
export default async function DnaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  redirect(params.entry === 'review' ? '/onboarding-v2?review=1' : '/onboarding-v2');
}
