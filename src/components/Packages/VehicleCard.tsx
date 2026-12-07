import React from "react";
import { Vehicle } from "@/types/vehicle";
import { CommonCard } from "@/components/common";

interface VehicleCardProps {
  vehicle: Vehicle;
  reviewCount?: number;
  averageRating?: number | null;
  imagePriority?: "high" | "eager";
}

/** Links to the vehicle page. */
const VehicleCard: React.FC<VehicleCardProps> = ({ vehicle, reviewCount = 0, averageRating = null, imagePriority }) => (
  <CommonCard type="vehicle" data={vehicle} reviewCount={reviewCount} averageRating={averageRating} imagePriority={imagePriority} />
);

export default VehicleCard;
