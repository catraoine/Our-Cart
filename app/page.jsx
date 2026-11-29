import { redirect } from "next/navigation";
import { isAuthed, viewerName } from "@/lib/auth";
import Cart from "@/components/Cart";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (!(await isAuthed())) redirect("/login");
  return <Cart me={await viewerName()} />;
}
