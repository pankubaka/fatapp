import { getEntries } from "@/lib/db";
import Dashboard from "@/components/Dashboard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Home() {
  const entries = await getEntries();
  return <Dashboard initialEntries={entries} />;
}
