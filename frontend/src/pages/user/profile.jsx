// pages/ProfilePage.jsx
import React, { useState, useRef, useEffect } from "react";
import { FaUserCircle } from "react-icons/fa";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

function authHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("access_token") || ""}`,
    "ngrok-skip-browser-warning": "true",
  };
}

export default function ProfilePage() {
  const [profileImage, setProfileImage] = useState(null);
  const [userData, setUserData]         = useState(null);
  const [loading, setLoading]           = useState(true);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        // ดึงข้อมูล user จาก token โดยตรง (endpoint /auth/me หรือ /users/me)
        const res = await fetch(`${API_BASE}/auth/me`, {
          headers: authHeaders(),
        });

        if (!res.ok) throw new Error("โหลดข้อมูลไม่สำเร็จ");
        const data = await res.json();

        setUserData({
          name:       data.full_name  || data.name       || "-",
          position:   data.position   || data.job_title  || "-",
          branch:     data.branch_id  || data.branch     || "-",
          employeeId: data.emp_code   || "-",
          phone:      data.phone      || "-",
          email:      data.email      || "-",
          role:       data.role       || "-",
        });
      } catch (err) {
        console.error("Profile fetch error:", err);
        // fallback: ดึงจาก localStorage ที่เก็บตอน login
        const stored = localStorage.getItem("user");
        if (stored) {
          const u = JSON.parse(stored);
          setUserData({
            name:       u.full_name  || u.name       || "-",
            position:   u.position   || "-",
            branch:     u.branch_id  || u.branch     || "-",
            employeeId: u.emp_code   || "-",
            phone:      u.phone      || "-",
            email:      u.email      || "-",
            role:       u.role       || "-",
          });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProfileImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 border-4 border-gray-300 border-t-black rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">กำลังโหลดข้อมูลผู้ใช้...</p>
        </div>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        ไม่พบข้อมูลผู้ใช้ กรุณาเข้าสู่ระบบใหม่
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-black text-white flex items-center justify-center shadow-md">
            <FaUserCircle size={28} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">บัญชีของฉัน</h1>
            <p className="text-xs text-gray-500 mt-0.5">ข้อมูลบัญชีและการตั้งค่า</p>
          </div>
        </div>

        {/* Main */}
        <div className="rounded-3xl bg-white p-12 shadow-sm border border-gray-50 flex flex-col items-center">

          {/* รูปโปรไฟล์ */}
          <div className="relative mb-4">
            <div className="h-40 w-40 rounded-full border-4 border-[#72C1D1] p-1 overflow-hidden bg-gray-100 flex items-center justify-center shadow-md">
              {profileImage ? (
                <img src={profileImage} alt="Profile" className="h-full w-full rounded-full object-cover" />
              ) : (
                <FaUserCircle className="h-full w-full text-gray-300" />
              )}
            </div>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageChange}
            accept="image/*"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current.click()}
            className="text-[#8BC34A] font-bold text-sm mb-12 hover:underline"
          >
            แก้ไขโปรไฟล์
          </button>

          {/* ข้อมูล */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
            <InfoBox title="ข้อมูลผู้ใช้">
              <InfoItem label="ชื่อ-นามสกุล"  value={userData.name} />
              <InfoItem label="ตำแหน่ง"        value={userData.position} />
              <InfoItem label="สาขา"            value={userData.branch} />
              <InfoItem label="รหัสพนักงาน"    value={userData.employeeId} />
            </InfoBox>

            <InfoBox title="ข้อมูลติดต่อ">
              <InfoItem label="เบอร์โทรศัพท์" value={userData.phone} />
              <InfoItem label="อีเมล"          value={userData.email} />
            </InfoBox>
          </div>

        </div>
      </div>
    </div>
  );
}

function InfoBox({ title, children }) {
  return (
    <div className="rounded-2xl bg-gray-50 p-8 border">
      <h2 className="font-bold mb-6 border-b pb-2">{title}</h2>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div className="flex justify-between text-sm border-b pb-2">
      <span className="text-gray-500">{label} :</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}