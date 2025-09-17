import React from "react";
import { getSavedUser, logoutUser } from "../utils/storage";
import { useNavigate } from "react-router-dom";
import GenerateQR from "./GenerateQR";
import TeacherSections from "./TeacherSections";

export default function TeacherDashboard() {
  const user = getSavedUser();
  const navigate = useNavigate();

  if (!user) {
    return <h2 className="text-red-600 p-6">❌ No teacher logged in</h2>;
  }

  const handleLogout = () => {
    logoutUser();
    navigate("/");
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="header mb-6">
        <div className="flex items-center space-x-3 mb-2">
          <h1 className="text-3xl font-bold text-gray-800">👨‍🏫 Teacher Dashboard</h1>
        </div>
        <p className="text-gray-600">Welcome, <b>{user.name}</b></p>
        <p className="text-sm text-gray-500">Email: {user.email}</p>

        <button
          onClick={handleLogout}
          className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
        >
          🚪 Logout
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="bg-white rounded-lg shadow-md p-6">
          <GenerateQR token={user.token} />
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <TeacherSections embed={true} />
        </div>
      </div>
    </div>
  );
}
