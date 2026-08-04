import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/dal";
import { getNotesForUser } from "@/app/actions/note";
import Notes from "@/components/smart-notes/Notes";

export default async function SmartNotesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const notes = await getNotesForUser();

  return <Notes initialNotes={notes} />;
}
