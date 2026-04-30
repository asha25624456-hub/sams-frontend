// pages/CartPage.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";

function CartItem({ item, onQuantityChange, onRemove }) {
  const handleDecrease = () => {
    if (item.quantity > 1) onQuantityChange(item.id, item.quantity - 1);
  };
  const handleIncrease = () => {
    if (item.quantity < item.maxStock) onQuantityChange(item.id, item.quantity + 1);
  };
  const handleInputChange = (e) => {
    const value = parseInt(e.target.value) || 1;
    onQuantityChange(item.id, Math.min(Math.max(1, value), item.maxStock));
  };

  return (
    <div className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="h-20 w-20 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
        <img src={item.image} alt={item.name} className="w-full h-full object-cover"
          onError={(e) => { e.target.style.display = "none"; }} />
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-semibold text-gray-900 truncate">{item.name}</h3>
        <p className="text-xs text-gray-500 mt-1">{item.unit} · เหลือ {item.maxStock} {item.unit}</p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <button onClick={handleDecrease} disabled={item.quantity <= 1}
          className="h-8 w-8 rounded-lg border hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">−</button>
        <input type="number" value={item.quantity} onChange={handleInputChange}
          min={1} max={item.maxStock} className="h-8 w-16 rounded-lg border text-center text-sm" />
        <button onClick={handleIncrease} disabled={item.quantity >= item.maxStock}
          className="h-8 w-8 rounded-lg border hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">+</button>
      </div>
      <button onClick={() => onRemove(item.id)}
        className="text-red-400 hover:text-red-600 flex-shrink-0 ml-2">✕</button>
    </div>
  );
}

function ConfirmModal({ cart, onConfirm, onCancel, submitting }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={onCancel}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-1">ยืนยันการส่งคำขอเบิก</h2>
        <p className="text-sm text-gray-500 mb-4">รายการสินค้า {cart.length} รายการ</p>

        <div className="bg-gray-50 rounded-xl p-3 mb-5 space-y-1 max-h-48 overflow-y-auto">
          {cart.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-gray-700">{item.name}</span>
              <span className="font-semibold">{item.quantity} {item.unit}</span>
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <button onClick={onCancel} disabled={submitting}
            className="flex-1 border rounded-xl py-2.5 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50">
            ยกเลิก
          </button>
          <button onClick={onConfirm} disabled={submitting}
            className="flex-1 bg-green-500 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-green-600 disabled:opacity-50 flex items-center justify-center gap-2">
            {submitting
              ? <><span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />กำลังส่ง...</>
              : "ยืนยันส่งคำขอ"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CartPage() {
  const navigate = useNavigate();
  const { cart, updateCartQuantity, removeFromCart, submitRequest } = useCart();
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting]   = useState(false);
  const [error, setError]             = useState("");

  const handleConfirm = async () => {
    setSubmitting(true);
    setError("");
    try {
      await submitRequest();        // เรียก API จริง + โหลด requests ใหม่
      setShowConfirm(false);
      //navigate("/requests");        // ไปหน้ารายการคำขอ//
    } catch (err) {
      setError(err.message || "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-5xl">

        <div className="mb-6 flex items-center justify-between rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-black text-white flex items-center justify-center text-xl">🛒</div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">ตะกร้าเบิกของ</h1>
              <p className="text-sm text-gray-500">สินค้าในตะกร้า {cart.length} รายการ</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => navigate("/borrow-material")}
              className="rounded-xl border px-5 py-2.5 text-sm font-semibold hover:bg-gray-50">
              ← เพิ่มสินค้า
            </button>
            <button onClick={() => setShowConfirm(true)} disabled={cart.length === 0}
              className="rounded-xl bg-green-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors">
              ส่งคำขอเบิก
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-600">{error}</div>
        )}

        <div className="space-y-3">
          {cart.length > 0 ? (
            cart.map((item) => (
              <CartItem key={item.id} item={item}
                onQuantityChange={updateCartQuantity} onRemove={removeFromCart} />
            ))
          ) : (
            <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
              <div className="text-6xl mb-4">🛒</div>
              <p className="text-lg font-semibold text-gray-800">ตะกร้าว่างเปล่า</p>
              <p className="text-sm text-gray-500 mt-2">ยังไม่มีสินค้าในตะกร้า</p>
              <button onClick={() => navigate("/borrow-material")}
                className="mt-4 bg-black text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-800">
                ไปเลือกสินค้า
              </button>
            </div>
          )}
        </div>
      </div>

      {showConfirm && (
        <ConfirmModal cart={cart} onConfirm={handleConfirm}
          onCancel={() => !submitting && setShowConfirm(false)} submitting={submitting} />
      )}
    </div>
  );
}