import { useState, useEffect } from "react";
import { FaHistory, FaCalendarAlt, FaChevronDown } from "react-icons/fa";
import DatePicker, { registerLocale } from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import th from "date-fns/locale/th";
import api from "../../services/api";

registerLocale("th", th);

const STATUS_STYLE = {
  REJECTED: "bg-red-100 text-red-700 border-red-200",
  ISSUED: "bg-blue-100 text-blue-700 border-blue-200",
};

const STATUS_LABEL = {
  REJECTED: "ไม่อนุมัติ",
  ISSUED: "เบิกจ่ายแล้ว",
};

// ── HistoryDetailModal ────────────────────────────────────────────

function HistoryDetailModal({ record, onClose }) {
  const [items, setItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);

  // ดึง items จาก /requests/{id} ตอนเปิด modal
  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const res = await api.get(`/requests/${record.mat_req_id}`);
        setItems(res.data.items || []);
      } catch (err) {
        console.error("ดึงรายละเอียดไม่สำเร็จ:", err);
      } finally {
        setLoadingItems(false);
      }
    };
    fetchDetail();
  }, [record.mat_req_id]);

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* หัว Modal */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="font-bold text-lg">{record.mat_req_code}</h2>
            <p className="text-xs text-gray-500">
              {new Date(record.req_date).toLocaleDateString("th-TH", {
                day: "2-digit",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
              STATUS_STYLE[record.req_status] ||
              "bg-gray-100 text-gray-500 border-gray-200"
            }`}
          >
            {STATUS_LABEL[record.req_status] || record.req_status}
          </span>
        </div>

        {/* ข้อมูลหัว */}
        <div className="space-y-1 text-sm mb-4">
          <div className="flex justify-between">
            <span className="text-gray-500">ผู้ขอ:</span>
            <span className="font-medium">{record.full_name || "-"}</span>
          </div>
        </div>

        {/* รายการวัสดุ */}
        <div className="bg-gray-50 rounded-xl p-3 space-y-2">
          <p className="text-xs font-semibold text-gray-500">รายการวัสดุ</p>

          {loadingItems ? (
            <div className="flex items-center gap-2 text-sm text-gray-400 py-2">
              <div className="h-4 w-4 border-2 border-gray-300 border-t-gray-500 rounded-full animate-spin" />
              กำลังโหลด...
            </div>
          ) : items.length === 0 ? (
            <p className="text-sm text-gray-400">ไม่มีรายการ</p>
          ) : (
            items.map((item, index) => (
              <div
                key={item.detail_id || index}
                className="flex justify-between text-sm py-1 border-b border-gray-100 last:border-0"
              >
                <span className="text-gray-700">{item.mat_name}</span>
                <span className="font-semibold">
                  {item.approve_qty > 0 ? item.approve_qty : item.req_qty}
                </span>
              </div>
            ))
          )}
        </div>

        <button
          onClick={onClose}
          className="mt-4 w-full border rounded-xl py-2.5 text-sm font-semibold hover:bg-gray-50 transition"
        >
          ปิด
        </button>
      </div>
    </div>
  );
}

// ── MAIN PAGE ─────────────────────────────────────────────────────

export default function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(null);
  const [searchId, setSearchId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedRecord, setSelectedRecord] = useState(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await api.get("/requests/mine");
        setHistory(
          res.data.filter((r) => ["ISSUED", "REJECTED"].includes(r.req_status))
        );
      } catch (error) {
        console.error("ดึงประวัติไม่สำเร็จ:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const historyData = history.filter((item) => {
    const matchId = item.mat_req_code
      .toLowerCase()
      .includes(searchId.toLowerCase());
    const matchStatus =
      selectedStatus === "all" || item.req_status === selectedStatus;
    const matchDate = !startDate
      ? true
      : new Date(item.req_date).toDateString() ===
        new Date(startDate).toDateString();
    return matchId && matchStatus && matchDate;
  });

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-xl bg-black text-white flex items-center justify-center">
              <FaHistory size={26} />
            </div>
            <div>
              <h1 className="text-2xl font-bold">ประวัติการเบิก</h1>
              <p className="text-sm text-gray-500">
                ทั้งหมด {historyData.length} รายการ
              </p>
            </div>
          </div>
        </div>

        {/* Filter */}
        <div className="mb-6 bg-white p-4 rounded-2xl shadow-sm border flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="ค้นหารหัสคำขอ"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            className="flex-1 border rounded-xl px-4 py-2 text-sm min-w-[140px]"
          />

          <div className="relative flex-1 min-w-[140px]">
            <DatePicker
              selected={startDate}
              onChange={(date) => setStartDate(date)}
              locale="th"
              dateFormat="dd/MM/yyyy"
              placeholderText="เลือกวันที่"
              className="w-full border rounded-xl px-4 py-2 text-sm"
            />
            <FaCalendarAlt className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>

          <div className="relative flex-1 min-w-[140px]">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full border rounded-xl px-4 py-2 text-sm appearance-none"
            >
              <option value="all">รวมสถานะ</option>
              <option value="ISSUED">เบิกจ่ายแล้ว</option>
              <option value="REJECTED">ไม่อนุมัติ</option>
            </select>
            <FaChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-gray-400">
              <div className="h-8 w-8 border-4 border-gray-300 border-t-black rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm">กำลังโหลด...</p>
            </div>
          ) : historyData.length === 0 ? (
            <div className="py-16 text-center">
              <div className="text-5xl mb-3">📂</div>
              <p className="font-semibold text-gray-700">ยังไม่มีประวัติการเบิก</p>
              <p className="text-sm text-gray-400 mt-1">
                ประวัติจะปรากฏเมื่อคำขอเบิกสำเร็จหรือถูกปฏิเสธ
              </p>
            </div>
          ) : (
            <table className="w-full text-center text-sm">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="py-4 px-4 font-semibold text-gray-600">รหัสคำขอ</th>
                  <th className="py-4 px-4 font-semibold text-gray-600">วันที่</th>
                  <th className="py-4 px-4 font-semibold text-gray-600">จำนวน</th>
                  <th className="py-4 px-4 font-semibold text-gray-600">ผู้ขอ</th>
                  <th className="py-4 px-4 font-semibold text-gray-600">สถานะ</th>
                  <th className="py-4 px-4 font-semibold text-gray-600">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {historyData.map((item) => (
                  <tr
                    key={item.mat_req_id}
                    className="border-b hover:bg-gray-50 transition"
                  >
                    <td className="py-4 px-4 font-medium">{item.mat_req_code}</td>
                    <td className="py-4 px-4 text-gray-600">
                      {new Date(item.req_date).toLocaleDateString("th-TH", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-4 px-4">{item.items_count ?? "-"} รายการ</td>
                    <td className="py-4 px-4 text-gray-600">{item.full_name}</td>
                    <td className="py-4 px-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${
                          STATUS_STYLE[item.req_status] ||
                          "bg-gray-100 text-gray-500 border-gray-200"
                        }`}
                      >
                        {STATUS_LABEL[item.req_status] || item.req_status}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <button
                        onClick={() => setSelectedRecord(item)}
                        className="text-blue-500 hover:underline text-sm font-medium"
                      >
                        ดูรายละเอียด
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selectedRecord && (
        <HistoryDetailModal
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
        />
      )}
    </div>
  );
} 