import LoginForm from "./_components/LoginForm.js";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const callbackUrl = typeof params?.callbackUrl === "string" ? params.callbackUrl : "";
  return <LoginForm callbackUrl={callbackUrl} />;
}
