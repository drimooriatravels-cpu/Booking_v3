import React from "react";
import { TravelPackage } from "@/types/packages";
import { CommonCard } from "@/components/common";

interface TravelPackageCardProps {
  package: TravelPackage;
  reviewCount?: number;
  averageRating?: number | null;
  imagePriority?: "high" | "eager";
}

/** Links to the package page. */
const TravelPackageCard: React.FC<TravelPackageCardProps> = ({ package: pkg, reviewCount = 0, averageRating = null, imagePriority }) => (
  <CommonCard type="travel" data={pkg} reviewCount={reviewCount} averageRating={averageRating} imagePriority={imagePriority} />
);

export default TravelPackageCard;
