// pages/BorrowMaterialPage.jsx
import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaTimes } from "react-icons/fa";
import { useCart } from "../../context/CartContext";
import Toast from "../../components/toast";
import api from "../../services/api";

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between text-sm mb-1">
      <span className="text-gray-500">{label}</span>
      <span className="font-semibold">{value || "-"}</span>
    </div>
  );
}

// ── Modal แจ้งเตือนไม่มีสิทธิ์ ──────────────────────────────────
function NoPermissionModal({ onClose }) {
  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-5xl mb-3">🚫</div>
        <h2 className="text-lg font-bold text-gray-900 mb-2">ไม่มีสิทธิ์เบิกพัสดุ</h2>
        <p className="text-sm text-gray-500 mb-5">
          บัญชีของคุณไม่มีสิทธิ์เพิ่มสินค้าลงตะกร้า<br />
          กรุณาติดต่อผู้ดูแลระบบ
        </p>
        <button
          onClick={onClose}
          className="w-full bg-black text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-gray-800 transition"
        >
          ปิด
        </button>
      </div>
    </div>
  );
}

export default function BorrowMaterialPage() {
  const navigate = useNavigate();
  const { addToCart, cartCount } = useCart();

  // ✅ ใช้ can_request จาก localStorage แทน role
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const canBorrow = user.can_request === true;

  const [materials, setMaterials] = useState([]);
  const [loadingMat, setLoadingMat] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [query, setQuery] = useState("");
  const [showNoPermission, setShowNoPermission] = useState(false);

  useEffect(() => {
    const fetchMaterials = async () => {
      try {
        const res = await api.get("/materials/");
        setMaterials(res.data);
      } catch (err) {
        console.error("ดึงข้อมูลวัสดุไม่สำเร็จ:", err);
      } finally {
        setLoadingMat(false);
      }
    };
    fetchMaterials();
  }, []);

  const sections = useMemo(() => {
    const filtered = query.trim()
      ? materials.filter(
          (m) =>
            m.mat_name.toLowerCase().includes(query.toLowerCase()) ||
            m.mat_type.toLowerCase().includes(query.toLowerCase()) ||
            m.mat_code.toLowerCase().includes(query.toLowerCase())
        )
      : materials;

    const grouped = {};
    filtered.forEach((m) => {
      if (!grouped[m.mat_type]) grouped[m.mat_type] = [];
      grouped[m.mat_type].push(m);
    });
    return Object.keys(grouped).map((k) => ({ title: k, items: grouped[k] }));
  }, [materials, query]);

  // ✅ เช็ค can_request ก่อนเพิ่มตะกร้า
  const handleAddToCart = (item) => {
    if (!canBorrow) {
      setShowNoPermission(true);
      return;
    }
    addToCart(item);
    setToastMsg(`เพิ่ม "${item.mat_name}" ลงตะกร้าแล้ว`);
    setShowToast(true);
  };

  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">เบิกพัสดุ</h1>
        <button
          onClick={() => navigate("/cart")}
          className="relative flex items-center gap-2 bg-black text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-800 transition"
        >
          🛒 ตะกร้า
          {cartCount > 0 && (
            <span className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-green-500 text-white text-xs flex items-center justify-center font-bold">
              {cartCount}
            </span>
          )}
        </button>
      </div>

      {/* Search bar */}
      <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-full px-4 py-2.5 w-full max-w-sm mb-6 shadow-sm">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-4 h-4 text-gray-400 flex-shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          placeholder="ค้นหาพัสดุ..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="bg-transparent outline-none text-sm w-full text-gray-700 placeholder-gray-400"
        />
        {query && (
          <button onClick={() => setQuery("")} className="text-gray-400 hover:text-gray-600">
            <FaTimes size={12} />
          </button>
        )}
      </div>

      {/* Loading */}
      {loadingMat && (
        <div className="text-center text-gray-400 text-sm py-16">กำลังโหลดข้อมูล...</div>
      )}

      {/* ไม่พบผลลัพธ์ */}
      {!loadingMat && sections.length === 0 && (
        <div className="text-center text-gray-400 text-sm py-16">
          {query ? `ไม่พบพัสดุที่ค้นหา "${query}"` : "ไม่มีข้อมูลวัสดุ"}
        </div>
      )}

      {/* รายการพัสดุ */}
      {!loadingMat &&
        sections.map((sec) => (
          <div key={sec.title} className="mb-8">
            <h2 className="font-bold text-lg mb-3">{sec.title}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {sec.items.map((item) => (
                <div
                  key={item.mat_id}
                  className="border rounded-2xl p-4 bg-white shadow-sm hover:shadow-md transition"
                >
                  <div className="h-32 bg-gray-100 rounded-xl overflow-hidden">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.mat_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300 text-3xl">
                        📦
                      </div>
                    )}
                  </div>
                  <p className="mt-3 font-semibold">{item.mat_name}</p>
                  <p className="text-xs text-gray-500">
                    เหลือ {item.balance_qty} {item.mat_unit}
                  </p>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => setSelectedItem(item)}
                      className="flex-1 border border-gray-300 rounded-xl py-2 text-sm hover:bg-gray-100"
                    >
                      ดูรายละเอียด
                    </button>
                    {/* ✅ ปุ่มเพิ่ม — disable เมื่อ can_request = false */}
                    <button
                      onClick={() => handleAddToCart(item)}
                      disabled={!canBorrow}
                      className={`flex-1 rounded-xl py-2 text-sm font-semibold transition ${
                        canBorrow
                          ? "bg-black text-white hover:bg-gray-800"
                          : "bg-gray-200 text-gray-400 cursor-not-allowed"
                      }`}
                    >
                      เพิ่ม
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

      {/* Modal รายละเอียด */}
      {selectedItem && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white p-6 rounded-2xl w-80 relative shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-700"
              onClick={() => setSelectedItem(null)}
            >
              <FaTimes />
            </button>
            <h2 className="font-bold mb-4">รายละเอียดวัสดุ</h2>
            {selectedItem.image ? (
              <img
                src={selectedItem.image}
                alt={selectedItem.mat_name}
                className="w-full h-40 object-cover rounded-xl mb-4"
              />
            ) : (
              <div className="w-full h-40 bg-gray-100 rounded-xl mb-4 flex items-center justify-center text-5xl">
                📦
              </div>
            )}
            <InfoRow label="รหัส" value={selectedItem.mat_code} />
            <InfoRow label="ชื่อ" value={selectedItem.mat_name} />
            <InfoRow label="หน่วย" value={selectedItem.mat_unit} />
            <InfoRow label="ประเภท" value={selectedItem.mat_type} />
            <InfoRow label="คงเหลือ" value={`${selectedItem.balance_qty} ${selectedItem.mat_unit}`} />

            {/* ✅ ปุ่มใน Modal — disable เมื่อ can_request = false */}
            <button
              onClick={() => {
                handleAddToCart(selectedItem);
                if (canBorrow) setSelectedItem(null);
              }}
              disabled={!canBorrow}
              className={`mt-4 w-full rounded-xl py-2.5 text-sm font-semibold transition ${
                canBorrow
                  ? "bg-black text-white hover:bg-gray-800"
                  : "bg-gray-200 text-gray-400 cursor-not-allowed"
              }`}
            >
              {canBorrow ? "เพิ่มลงตะกร้า" : "ไม่มีสิทธิ์เบิก"}
            </button>
          </div>
        </div>
      )}

      {/* ✅ Modal แจ้งเตือนไม่มีสิทธิ์ */}
      {showNoPermission && (
        <NoPermissionModal onClose={() => setShowNoPermission(false)} />
      )}

      <Toast show={showToast} message={toastMsg} onClose={() => setShowToast(false)} />
    </div>
  );
}