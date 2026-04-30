import { useState, useEffect } from "react";
import { FaFileAlt, FaTimes } from "react-icons/fa";
import { useNavigate, useLocation } from "react-router-dom"; // ✅ เพิ่ม useLocation
import api from "../../services/api";

const STATUS_COLORS = {
  PENDING: "bg-purple-100 text-purple-700 border-purple-200",
  APPROVED: "bg-green-100 text-green-700 border-green-200",
  REJECTED: "bg-red-100 text-red-700 border-red-200",
  CANCELLED: "bg-gray-100 text-gray-500 border-gray-200",
};

const STATUS_LABELS = {
  PENDING: "รอดำเนินการ",
  APPROVED: "อนุมัติแล้ว",
  REJECTED: "ไม่อนุมัติ",
  ISSUED: "เบิกจ่ายแล้ว",
  CANCELLED: "ยกเลิกแล้ว",
};

function ConfirmDialog({ reqCode, onConfirm, onCancel, loading }) {
  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
      onClick={onCancel}
    >
      <div
        className="bg-white rounded-2xl shadow-xl p-6 w-80 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
          onClick={onCancel}
        >
          <FaTimes />
        </button>

        <div className="text-3xl mb-3 text-center">🗑️</div>
        <h2 className="text-center font-bold text-lg mb-1">ยืนยันการยกเลิก</h2>
        <p className="text-center text-sm text-gray-500 mb-5">
          ต้องการยกเลิกคำขอ{" "}
          <span className="font-semibold text-gray-700">{reqCode}</span>{" "}
          ใช่หรือไม่?
        </p>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold hover:bg-gray-50 transition disabled:opacity-50"
          >
            ไม่ใช่
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 rounded-xl bg-red-500 text-white py-2.5 text-sm font-semibold hover:bg-red-600 transition disabled:opacity-50"
          >
            {loading ? "กำลังยกเลิก..." : "ยืนยัน"}
          </button>
        </div>
      </div>
    </div>
  );
}

function RequestCard({ request, onCancelSuccess }) {
  const navigate = useNavigate();
  const [showConfirm, setShowConfirm] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.post(`/requests/${request.mat_req_id}/cancel`);
      setShowConfirm(false);
      onCancelSuccess(request.mat_req_id);
    } catch (error) {
      console.error("ยกเลิกไม่สำเร็จ:", error);
      alert("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <>
      <div className="rounded-2xl border bg-white p-6 shadow-sm hover:shadow-md transition">
        <div className="flex justify-between mb-4">
          <div>
            <p className="text-xs text-gray-500">เลขคำขอ</p>
            <p className="text-lg font-bold">{request.mat_req_code}</p>
          </div>
          <span
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border self-start ${
              STATUS_COLORS[request.req_status] ||
              "bg-gray-100 text-gray-600 border-gray-200"
            }`}
          >
            {STATUS_LABELS[request.req_status] || request.req_status}
          </span>
        </div>

        <div className="space-y-2 mb-4 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">วันที่ขอ:</span>
            <span className="font-medium">
              {new Date(request.req_date).toLocaleDateString("th-TH", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">เวลา:</span>
            <span className="font-medium">
              {new Date(request.req_date).toLocaleTimeString("th-TH", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">ผู้ขอ:</span>
            <span className="font-medium">{request.full_name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">จำนวนรายการ:</span>
            <span className="font-medium">
              {request.items_count ?? "-"} รายการ
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          {request.req_status === "PENDING" && (
            <button
              onClick={() => setShowConfirm(true)}
              className="flex-1 rounded-xl border border-red-200 text-red-500 py-2.5 text-sm font-semibold hover:bg-red-50 transition"
            >
              ยกเลิก
            </button>
          )}
          <button
            onClick={() => navigate(`/requests/${request.mat_req_id}`)}
            className={`rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-gray-800 transition ${
              request.req_status === "PENDING" ? "flex-1" : "w-full"
            }`}
          >
            ดูรายละเอียด
          </button>
        </div>
      </div>

      {showConfirm && (
        <ConfirmDialog
          reqCode={request.mat_req_code}
          onConfirm={handleCancel}
          onCancel={() => setShowConfirm(false)}
          loading={cancelling}
        />
      )}
    </>
  );
}

export default function RequestListPage() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const location = useLocation(); // ✅ ใช้ location.key เป็น dependency

  useEffect(() => {
    const fetchRequests = async () => {
      setRequests([]); // ✅ ล้างข้อมูลเก่าก่อนเสมอ
      setLoading(true); // ✅ reset loading
      try {
        const res = await api.get("/requests/mine");
        setRequests(
          res.data.filter(
            (r) => !["ISSUED", "REJECTED"].includes(r.req_status),
          ),
        );
      } catch (error) {
        console.error("ดึงข้อมูลไม่สำเร็จ:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, [location.key]); // ✅ ดึงใหม่ทุกครั้งที่ navigate มาหน้านี้

  const handleCancelSuccess = (cancelledId) => {
    setRequests((prev) => prev.filter((r) => r.mat_req_id !== cancelledId));
  };

  const filtered =
    filter === "all"
      ? requests
      : requests.filter((r) => r.req_status === filter);

  const filterOptions = [
    { label: "ทั้งหมด", value: "all" },
    { label: "รอดำเนินการ", value: "PENDING" },
    { label: "อนุมัติแล้ว", value: "APPROVED" },
    { label: "ยกเลิกแล้ว", value: "CANCELLED" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-black text-white flex items-center justify-center">
            <FaFileAlt size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">รายการคำขอ</h1>
            <p className="text-sm text-gray-500">
              ทั้งหมด {requests.length} รายการ
            </p>
          </div>
        </div>

        <div className="mb-6">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm outline-none focus:ring-2 focus:ring-black/10 cursor-pointer"
          >
            {filterOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-12 text-center text-gray-400">
            กำลังโหลด...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <div className="text-5xl mb-3">📋</div>
            <p className="font-semibold text-gray-700">ยังไม่มีรายการคำขอ</p>
            <p className="text-sm text-gray-400 mt-1">
              คำขอที่ส่งแล้วจะปรากฏที่นี่
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((req) => (
              <RequestCard
                key={req.mat_req_id}
                request={req}
                onCancelSuccess={handleCancelSuccess}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}