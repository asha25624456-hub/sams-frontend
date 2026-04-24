import { useState, useEffect } from "react";
import { FaFileAlt } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import api from '../../services/api';

const STATUS_COLORS = {
  PENDING:  "bg-purple-100 text-purple-700 border-purple-200",
  APPROVED: "bg-green-100 text-green-700 border-green-200",
  REJECTED: "bg-red-100 text-red-700 border-red-200",
};

const STATUS_LABELS = {
  PENDING:  "รอดำเนินการ",
  APPROVED: "อนุมัติแล้ว",
  REJECTED: "ไม่อนุมัติ",
};

function RequestCard({ request }) {
  const navigate = useNavigate();

  return (
    <div className="rounded-2xl border bg-white p-6 shadow-sm hover:shadow-md transition">
      <div className="flex justify-between mb-4">
        <div>
          <p className="text-xs text-gray-500">เลขคำขอ</p>
          <p className="text-lg font-bold">{request.mat_req_code}</p>
        </div>
        <span className={`px-4 py-1.5 rounded-full text-xs font-semibold border self-start ${STATUS_COLORS[request.req_status] || "bg-gray-100 text-gray-600 border-gray-200"}`}>
          {STATUS_LABELS[request.req_status] || request.req_status}
        </span>
      </div>

      <div className="space-y-2 mb-4 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">วันที่ขอ:</span>
          <span className="font-medium">
            {new Date(request.req_date).toLocaleDateString("th-TH", {
              day: "2-digit", month: "2-digit", year: "numeric",
            })}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">เวลา:</span>
          <span className="font-medium">
            {new Date(request.req_date).toLocaleTimeString("th-TH", {
              hour: "2-digit", minute: "2-digit",
            })}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">ผู้ขอ:</span>
          <span className="font-medium">{request.full_name}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">จำนวนรายการ:</span>
          <span className="font-medium">{request.items_count ?? "-"} รายการ</span>
        </div>
      </div>

      <button
        onClick={() => navigate(`/requests/${request.mat_req_id}`)}
        className="w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-gray-800 transition"
      >
        ดูรายละเอียด
      </button>
    </div>
  );
}

export default function RequestListPage() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const res = await api.get('/requests/mine');
        setRequests(res.data);
      } catch (error) {
        console.error("ดึงข้อมูลไม่สำเร็จ:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  const filtered = filter === "all"
    ? requests
    : requests.filter(r => r.req_status === filter);

  const filterOptions = [
    { label: "ทั้งหมด", value: "all" },
    { label: "รอดำเนินการ", value: "PENDING" },
    { label: "อนุมัติแล้ว", value: "APPROVED" },
    { label: "ไม่อนุมัติ", value: "REJECTED" },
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
            <p className="text-sm text-gray-500">ทั้งหมด {requests.length} รายการ</p>
          </div>
        </div>

        <div className="mb-6 flex gap-2 flex-wrap">
          {filterOptions.map((opt) => (
            <button key={opt.value} onClick={() => setFilter(opt.value)}
              className={`rounded-xl px-5 py-2 text-sm font-semibold transition ${
                filter === opt.value ? "bg-black text-white" : "bg-white border hover:bg-gray-100"
              }`}>
              {opt.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-12 text-center text-gray-400">กำลังโหลด...</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <div className="text-5xl mb-3">📋</div>
            <p className="font-semibold text-gray-700">ยังไม่มีรายการคำขอ</p>
            <p className="text-sm text-gray-400 mt-1">คำขอที่ส่งแล้วจะปรากฏที่นี่</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((req) => (
              <RequestCard key={req.mat_req_id} request={req} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}