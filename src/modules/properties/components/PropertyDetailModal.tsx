import React from "react";
import PropertyDetailPage from "../pages/PropertyDetailPage";

/**
 * PropertyDetailModal has been replaced by the dedicated full-page PropertyDetailPage.
 * Re-exported here to ensure full backward-compatibility with zero modal/overlay artifacts.
 */
export const PropertyDetailModal: React.FC<any> = (props) => {
  return <PropertyDetailPage {...props} />;
};

export default PropertyDetailModal;
