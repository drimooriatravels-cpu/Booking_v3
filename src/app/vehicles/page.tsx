import { Suspense } from "react";
import { getVehicles } from "@/lib/vehicles";
import { getVehicleReviewCounts } from "@/lib/reviews";
import VehiclesPageClient, { VehiclesPageStatic } from "@/components/Vehicles/VehiclesPageClient";

export default async function VehiclesPage() {
  const vehicles = await getVehicles();
  const reviewCounts = await getVehicleReviewCounts(vehicles.map((v) => v.id));
  const props = { initialVehicles: vehicles, reviewCounts };
  return (
    <Suspense fallback={<VehiclesPageStatic {...props} />}>
      <VehiclesPageClient {...props} />
    </Suspense>
  );
}
