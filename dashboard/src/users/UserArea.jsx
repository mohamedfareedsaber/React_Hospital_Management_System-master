import React, { useContext } from "react";
import { Context } from "../main";
import Admin from "./admin/Index";
import SuperAdmin from "./superadmin/Index";
import Doctor from "./doctor/Index";
import Receptionist from "./receptionist/Index";
import BranchManager from "./branchmanager/Index";
import Patient from "./patient/Index";

const UserArea = () => {
  const { user } = useContext(Context);
  if (!user) return null;
  if (user.role === "SuperAdmin") return <SuperAdmin />;
  if (user.role === "Admin") return <Admin />;
  if (user.role === "Doctor") return <Doctor />;
  if (user.role === "Receptionist") return <Receptionist />;
  if (user.role === "BranchManager") return <BranchManager />;
  return <Patient />;
};

export default UserArea;