import React from "react";
import EditPropertyPage from "../pages/EditPropertyPage";

/**
 * EditPropertyModal has been converted to the dedicated full-page EditPropertyPage.
 * Re-exported here to ensure full backward-compatibility with zero modal/overlay artifacts.
 */
export const EditPropertyModal: React.FC<any> = (props) => {
  return <EditPropertyPage {...props} />;
};

export default EditPropertyModal;
