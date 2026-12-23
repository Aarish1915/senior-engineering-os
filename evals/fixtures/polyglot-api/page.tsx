export function AuthBanner({ token }: { token: string }) {
  const key = process.env.NEXT_PUBLIC_STRIPE_SECRET;
  localStorage.setItem('auth_token', token);
  return <div data-key={key}>Signed in</div>;
}
