import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FaDownload } from "react-icons/fa";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

function authHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("access_token") || ""}`,
    "ngrok-skip-browser-warning": "true",
  };
}

const STATUS_COLORS = {
  PENDING: "bg-purple-100 text-purple-700",
  APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
  CANCELLED: "bg-gray-100 text-gray-500",
  ISSUED: "bg-blue-100 text-blue-700", // เผื่อสถานะนี้ไว้ด้วย
};

const STATUS_LABELS = {
  PENDING: "รอดำเนินการ",
  APPROVED: "อนุมัติแล้ว",
  REJECTED: "ไม่อนุมัติ",
  CANCELLED: "ยกเลิกแล้ว",
  ISSUED: "เบิกจ่ายแล้ว",
};

function Info({ label, value }) {
  return (
    <div className="bg-gray-50 rounded-xl p-4">
      <p className="text-gray-500 text-xs mb-1">{label}</p>
      <p className="font-medium text-sm">{value || "-"}</p>
    </div>
  );
}

export default function RequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/requests/${id}`, {
          headers: authHeaders(),
        });
        if (!res.ok) throw new Error("ไม่พบข้อมูลคำขอ");
        const data = await res.json();
        setRequest(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  // ✅ ฟังก์ชันดาวน์โหลด PDF ที่ถูกต้อง (แก้ไขเรื่องอ่านไฟล์ผิดรูปแบบแล้ว)
  const handleDownload = async () => {
    if (!request) return;
    setDownloading(true);
    try {
      // ให้สังเกตว่าเราไม่ส่ง "Content-Type" ใน GET request เพื่อหลีกเลี่ยงความสับสน
      const res = await fetch(`${API_BASE}/admin/requests/${id}/pdf`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("access_token") || ""}`,
          "ngrok-skip-browser-warning": "true",
        },
      });

      if (!res.ok) {
        throw new Error(`โหลดไฟล์ไม่สำเร็จ (Status: ${res.status})`);
      }

      // ✅ ใช้ .blob() เพื่ออ่านไฟล์เป็น Binary ไม่ใช่ .json()
      const blob = await res.blob();
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      
      const fileName = request.header?.mat_req_code 
        ? `request_${request.header.mat_req_code}.pdf` 
        : `request_${id}.pdf`;
        
      link.setAttribute("download", fileName);
      document.body.appendChild(link);
      link.click();

      // Clean up
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error("PDF download error:", e);
      alert("เกิดข้อผิดพลาดในการดาวน์โหลด PDF โปรดลองอีกครั้ง");
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        <div className="text-center">
          <div className="h-8 w-8 border-4 border-gray-300 border-t-black rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm">กำลังโหลดข้อมูล...</p>
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        <div className="text-center">
          <p className="font-semibold text-lg">{error || "ไม่พบข้อมูลคำขอ"}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 text-sm text-blue-500 hover:underline"
          >
            ← กลับ
          </button>
        </div>
      </div>
    );
  }

  const header = request.header;
  const items = request.items || [];
  const status = header.req_status;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-md">
        
        {/* Header */}
        <div className="border-b px-8 py-6 flex items-center justify-between">
          <div>
            <button
              onClick={() => navigate(-1)}
              className="text-sm text-gray-500 hover:text-black mb-2 block"
            >
              ← กลับ
            </button>
            <h1 className="text-2xl font-bold text-gray-800">
              รายละเอียดคำขอ {header.mat_req_code}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`px-4 py-1.5 rounded-full text-sm font-semibold ${STATUS_COLORS[status] || "bg-gray-100 text-gray-700"}`}
            >
              {STATUS_LABELS[status] || status}
            </span>

            {/* แสดงปุ่มดาวน์โหลดเมื่อเป็น APPROVED หรือ ISSUED */}
            {(status === "APPROVED" || status === "ISSUED") && (
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="flex items-center gap-2 rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 transition disabled:opacity-50"
              >
                <FaDownload size={13} />
                {downloading ? "กำลังดาวน์โหลด..." : "ดาวน์โหลด PDF"}
              </button>
            )}
          </div>
        </div>

        {/* Meta Info */}
        <div className="px-8 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <Info
            label="วันที่ขอ"
            value={
              header.req_date
                ? new Date(header.req_date).toLocaleDateString("th-TH", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "-"
            }
          />
          <Info label="ผู้ขอ" value={header.full_name} />
          <Info label="สถานะ" value={STATUS_LABELS[status] || status} />
        </div>

        {/* Items Table */}
        <div className="px-8 pb-8">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">
            รายการสินค้า ({items.length} รายการ)
          </h2>

          {items.length === 0 ? (
            <div className="rounded-xl border p-8 text-center text-gray-400 text-sm">
              ไม่มีรายการสินค้า
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border">
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold text-gray-600">ลำดับที่</th>
                    <th className="py-3 px-4 text-left font-semibold text-gray-600">รหัสวัสดุ</th>
                    <th className="py-3 px-4 text-left font-semibold text-gray-600">ชื่อวัสดุ</th>
                    <th className="py-3 px-4 text-center font-semibold text-gray-600">จำนวนที่ขอ</th>
                    <th className="py-3 px-4 text-center font-semibold text-gray-600">จำนวนที่อนุมัติ</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr
                      key={item.mat_id || index}
                      className="border-t hover:bg-gray-50 transition"
                    >
                      <td className="py-3 px-4 text-gray-400">{index + 1}</td>
                      <td className="py-3 px-4 text-gray-500">MAT-{item.mat_id}</td>
                      <td className="py-3 px-4 font-medium text-gray-800">{item.mat_name}</td>
                      <td className="py-3 px-4 text-center font-semibold text-gray-800">{item.req_qty}</td>
                      <td className="py-3 px-4 text-center text-gray-600">
                        {item.approve_qty > 0 ? (
                          <span className="text-green-600 font-semibold">{item.approve_qty}</span>
                        ) : (
                          <span className="text-gray-400">รออนุมัติ</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
