import { groups } from "@/lib/queries";
import { TopicForm } from "@/components/TopicForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Post" };

export default async function Submit({ searchParams }: PageProps<"/submit">) {
  const { group } = await searchParams;
  const all = (await groups()).sort((a, b) => a.name.localeCompare(b.name));
  const initial = all.find((g) => g.slug === group)?.id;
  return <TopicForm groups={all.map(({ id, name, slug }) => ({ id, name, slug }))} initialGroup={initial} />;
}
