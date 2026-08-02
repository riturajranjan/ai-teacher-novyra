import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/dal";
import { getDashboardData } from "@/lib/contentDal";
import { syncReminderNotifications } from "@/lib/notificationDal";
import Dashboard from "@/components/dashboard/Dashboard";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const data = await getDashboardData();
  if (!data) redirect("/login");

  await syncReminderNotifications(data.recommendations);

  return <Dashboard data={data} />;
}
