// context/CartContext.jsx
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";

const CartContext = createContext(null);

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

function authHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("access_token") || ""}`,
    "ngrok-skip-browser-warning": "true",
  };
}

export const STATUS_LABELS = {
  PENDING: "รอดำเนินการ",
  APPROVED: "อนุมัติแล้ว",
  REJECTED: "ไม่อนุมัติ",
};

export const STATUS_COLORS = {
  PENDING: "bg-purple-100 text-purple-700 border-purple-200",
  APPROVED: "bg-green-100 text-green-700 border-green-200",
  REJECTED: "bg-red-100 text-red-700 border-red-200",
};

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [requests, setRequests] = useState([]); // PENDING
  const [history, setHistory] = useState([]); // APPROVED / REJECTED
  const [loadingReqs, setLoadingReqs] = useState(false);

  // ── ดึงข้อมูลใบเบิกทั้งหมดของ user จาก API ──────────────────
  const fetchMyRequests = useCallback(async () => {
    const token = localStorage.getItem("access_token");
    if (!token) return;

    setLoadingReqs(true);
    try {
      // 1. ดึงรายการใบเบิกทั้งหมด
      const res = await fetch(`${API_BASE}/requests/mine`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("fetch failed");
      const data = await res.json();

      // 2. ดึง details ของแต่ละใบพร้อมกัน
      const withDetails = await Promise.all(
        data.map(async (r) => {
          try {
            const detailRes = await fetch(
              `${API_BASE}/requests/${r.mat_req_id}`,
              {
                headers: authHeaders(),
              },
            );
            if (!detailRes.ok) return { ...r, details: [] };
            const detail = await detailRes.json();
            return { ...r, details: detail.items || [] };
          } catch {
            return { ...r, details: [] };
          }
        }),
      );

      const pending = withDetails
        .filter((r) => r.req_status === "PENDING")
        .map(normalize);
      const finished = withDetails
        .filter((r) => ["APPROVED", "REJECTED"].includes(r.req_status))
        .map(normalize);

      setRequests(pending);
      setHistory(finished);
    } catch (err) {
      console.error("fetchMyRequests error:", err);
    } finally {
      setLoadingReqs(false);
    }
  }, []);

  // แปลง field จาก Backend → format ที่ทุกหน้าใช้อยู่
  function normalize(r) {
    return {
      // field เดิมจาก Backend
      mat_req_id: r.mat_req_id,
      mat_req_code: r.mat_req_code,
      req_status: r.req_status,
      req_date: r.req_date,
      user_id: r.user_id,
      // field ที่หน้าเก่าใช้ (map ให้ตรง)
      id: r.mat_req_code,
      status: r.req_status?.toLowerCase(),
      date: r.req_date ? new Date(r.req_date).toLocaleDateString("th-TH") : "-",
      requester: r.user_id,
      items: (r.details || []).map((d) => ({
        ...d,
        name: d.mat_name || `วัสดุ #${d.mat_id}`,
        quantity: d.req_qty,
      })),
      itemsCount: r.details?.length || 0,
    };
  }

  // โหลดครั้งแรกตอน mount
  useEffect(() => {
    fetchMyRequests();
  }, [fetchMyRequests]);

  // ── CART ──────────────────────────────────────────────────────

  const addToCart = useCallback((material) => {
    setCart((prev) => {
      const exists = prev.find((i) => i.id === material.mat_id);
      if (exists) {
        return prev.map((i) =>
          i.id === material.mat_id
            ? { ...i, quantity: Math.min(i.quantity + 1, i.maxStock) }
            : i,
        );
      }
      return [
        ...prev,
        {
          id: material.mat_id,
          name: material.mat_name,
          unit: material.mat_unit ?? "ชิ้น",
          quantity: 1,
          maxStock: material.balance_qty,
          image: material.image,
        },
      ];
    });
  }, []);

  const updateCartQuantity = useCallback((id, qty) => {
    setCart((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i)),
    );
  }, []);

  const removeFromCart = useCallback((id) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  // ── SUBMIT → POST /requests/ ──────────────────────────────────
  const submitRequest = useCallback(async () => {
    const payload = {
      items: cart.map((i) => ({
        mat_id: i.id,
        req_qty: i.quantity,
      })),
    };

    const res = await fetch(`${API_BASE}/requests/`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "ส่งคำขอไม่สำเร็จ");
    }

    const created = await res.json();
    clearCart();
    await fetchMyRequests(); // โหลดรายการใหม่ทันที
    return created.mat_req_code;
  }, [cart, clearCart, fetchMyRequests]);

  // ── VALUE ─────────────────────────────────────────────────────
  return (
    <CartContext.Provider
      value={{
        // cart
        cart,
        cartCount: cart.length,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,

        // requests / history
        requests,
        history,
        loadingReqs,
        fetchMyRequests,
        submitRequest,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
