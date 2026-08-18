import SignupForm from "./_components/SignupForm.js";

export const metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
      <SignupForm />
    </div>
  );
}
