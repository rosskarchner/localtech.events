import { ProfileForm } from "@/components/ProfileForm";
export const metadata = { title: "Your profile" };
export default async function Page({ searchParams }: PageProps<"/welcome">) {
  const { name } = await searchParams;
  return <ProfileForm suggestedName={typeof name === "string" ? name : ""} />;
}
