"use client";

import { useParams } from "next/navigation";
import { TravelerRiskProfile } from "@/features/admin/components/traveler-risk-profile";

export default function AdminTravelerRiskProfilePage() {
  const params = useParams<{ travelerProfileId: string }>();

  return <TravelerRiskProfile travelerProfileId={params.travelerProfileId} />;
}
