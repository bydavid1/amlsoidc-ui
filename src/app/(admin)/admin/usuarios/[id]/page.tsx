"use client";

import { useParams } from "next/navigation";
import { UserProfile } from "@/features/admin/components/user-profile";

export default function AdminUserProfilePage() {
  const params = useParams<{ id: string }>();

  return <UserProfile userId={params.id} />;
}
