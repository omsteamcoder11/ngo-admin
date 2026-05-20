import { useAuth } from "../context/AuthContext";
import { useEffect, useState } from "react";
import axios from "axios";
import Layout from "../components/Layout";

export default function MediaInquiries() {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const { token } = useAuth();
  const authToken = token || localStorage.getItem("token");

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchInquiries = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/media-inquiries`,
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      let result = [];
      if (Array.isArray(res.data)) result = res.data;
      else if (Array.isArray(res.data?.data)) result = res.data.data;
      else if (Array.isArray(res.data?.inquiries)) result = res.data.inquiries;
      setInquiries(result);
    } catch (err) {
      setError(`Failed to load: ${err.response?.data?.message || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await axios.patch(
        `${import.meta.env.VITE_API_URL}/api/media-inquiries/${id}/status`,
        { status },
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      setInquiries((prev) => prev.map((item) => item.id === id ? { ...item, status } : item));
      showToast("Status updated successfully");
    } catch {
      showToast("Failed to update status", "error");
    }
  };

  const deleteInquiry = async (id) => {
    setConfirmDelete(id);
  };

  const [confirmDelete, setConfirmDelete] = useState(null);

  const confirmDeleteAction = async () => {
    try {
      await axios.delete(
        `${import.meta.env.VITE_API_URL}/api/media-inquiries/${confirmDelete}`,
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      setInquiries((prev) => prev.filter((item) => item.id !== confirmDelete));
      showToast("Inquiry deleted successfully");
    } catch {
      showToast("Failed to delete", "error");
    } finally {
      setConfirmDelete(null);
    }
  };

  useEffect(() => {
    if (authToken) fetchInquiries();
    else { setError("Not logged in."); setLoading(false); }
  }, [authToken]);

  const statusStyle = (s) => ({
    background: s === "pending" ? "#fef3c7" : s === "reviewed" ? "#dbeafe" : "#d1fae5",
    color: s === "pending" ? "#92400e" : s === "reviewed" ? "#1e40af" : "#065f46",
  });

  if (loading) return (
    <Layout>
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: "40px", height: "40px", border: "3px solid #e2e8f0", borderTop: "3px solid #3b82f6", borderRadius: "50%", animation: "spin 1s linear infinite", margin: "0 auto 12px" }} />
          <p style={{ color: "#94a3b8", fontSize: "14px", fontWeight: "600" }}>Loading inquiries...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </Layout>
  );

  if (error) return (
    <Layout>
      <div style={{ padding: "32px", color: "#dc2626", fontWeight: "600" }}>{error}</div>
    </Layout>
  );

  return (
    <Layout>
      <div style={{ padding: "16px 20px", maxWidth: "1400px", margin: "0 auto" }}>

        {/* Toast */}
        {toast && (
          <div style={{
            position: "fixed", top: "24px", right: "24px", zIndex: 9999,
            background: toast.type === "error" ? "#dc2626" : "#16a34a",
            color: "white", padding: "14px 20px", borderRadius: "12px",
            fontSize: "14px", fontWeight: "700", boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
            display: "flex", alignItems: "center", gap: "8px",
            animation: "slideIn 0.3s ease"
          }}>
            {toast.type === "error" ? "❌" : "✅"} {toast.message}
          </div>
        )}

        {/* Custom Confirm Dialog */}
        {confirmDelete && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 9998,
            display: "flex", alignItems: "center", justifyContent: "center", padding: "20px"
          }}>
            <div style={{ background: "white", borderRadius: "20px", padding: "32px", maxWidth: "380px", width: "100%", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", textAlign: "center" }}>
              <div style={{ fontSize: "48px", marginBottom: "16px" }}>🗑️</div>
              <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#0f172a", marginBottom: "8px" }}>Delete Inquiry?</h3>
              <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "24px" }}>This action cannot be undone.</p>
              <div style={{ display: "flex", gap: "12px" }}>
                <button onClick={() => setConfirmDelete(null)}
                  style={{ flex: 1, padding: "12px", borderRadius: "10px", border: "2px solid #e2e8f0", background: "white", fontWeight: "700", fontSize: "14px", cursor: "pointer", color: "#64748b" }}>
                  Cancel
                </button>
                <button onClick={confirmDeleteAction}
                  style={{ flex: 1, padding: "12px", borderRadius: "10px", border: "none", background: "#dc2626", color: "white", fontWeight: "700", fontSize: "14px", cursor: "pointer" }}>
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        <style>{`
          @keyframes slideIn { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
          @keyframes spin { to { transform: rotate(360deg); } }
          .inquiry-row:hover { background: #f8fafc !important; }
          @media (max-width: 768px) { .desktop-table { display: none !important; } .mobile-cards { display: flex !important; } }
          @media (min-width: 769px) { .desktop-table { display: block !important; } .mobile-cards { display: none !important; } }
        `}</style>

        {/* Header */}
        <div style={{ marginBottom: "24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h1 style={{ fontSize: "clamp(20px, 4vw, 26px)", fontWeight: "900", color: "#0f172a", margin: 0 }}>Media Inquiries</h1>
            <p style={{ color: "#94a3b8", fontSize: "13px", marginTop: "4px" }}>
              {inquiries.length} {inquiries.length === 1 ? "inquiry" : "inquiries"} total
            </p>
          </div>
          <button onClick={fetchInquiries}
            style={{ background: "#f1f5f9", border: "none", borderRadius: "10px", padding: "9px 18px", fontSize: "13px", fontWeight: "700", color: "#475569", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}>
            🔄 Refresh
          </button>
        </div>

        {inquiries.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 20px", background: "white", borderRadius: "20px", border: "1px solid #f1f5f9" }}>
            <div style={{ fontSize: "48px", marginBottom: "12px" }}>📭</div>
            <p style={{ fontWeight: "800", fontSize: "16px", color: "#374151" }}>No inquiries yet</p>
            <p style={{ fontSize: "13px", color: "#94a3b8", marginTop: "6px" }}>Submissions from the website will appear here.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="desktop-table" style={{ display: "none" }}>
              <div style={{ background: "white", borderRadius: "16px", border: "1px solid #f1f5f9", overflowX: "auto", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "750px" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid #f1f5f9", background: "#fafafa" }}>
                      {["#", "Name", "Email", "Media Outlet", "Message", "Status", "Date", "Actions"].map(h => (
                        <th key={h} style={{ textAlign: "left", padding: "14px 16px", color: "#94a3b8", fontWeight: "700", fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.8px", whiteSpace: "nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {inquiries.map((item, idx) => (
                      <tr key={item.id} className="inquiry-row" style={{ borderBottom: "1px solid #f8fafc", background: "white", transition: "background 0.15s" }}>
                        <td style={{ padding: "14px 16px", color: "#cbd5e1", fontSize: "12px", fontWeight: "700" }}>{idx + 1}</td>
                        <td style={{ padding: "14px 16px", fontWeight: "700", color: "#0f172a", fontSize: "13px", whiteSpace: "nowrap" }}>{item.name}</td>
                        <td style={{ padding: "14px 16px", color: "#64748b", fontSize: "13px" }}>{item.email}</td>
                        <td style={{ padding: "14px 16px", color: "#64748b", fontSize: "13px", whiteSpace: "nowrap" }}>{item.media_outlet}</td>
                        <td style={{ padding: "14px 16px", color: "#64748b", fontSize: "13px", maxWidth: "220px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={item.message}>{item.message}</td>
                        <td style={{ padding: "14px 16px" }}>
                          <select value={item.status} onChange={(e) => updateStatus(item.id, e.target.value)}
                            style={{ fontSize: "11px", fontWeight: "700", padding: "5px 10px", borderRadius: "8px", border: "none", cursor: "pointer", ...statusStyle(item.status) }}>
                            <option value="pending">Pending</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </td>
                        <td style={{ padding: "14px 16px", color: "#94a3b8", fontSize: "12px", whiteSpace: "nowrap" }}>{new Date(item.created_at).toLocaleDateString()}</td>
                        <td style={{ padding: "14px 16px" }}>
                          <button onClick={() => deleteInquiry(item.id)}
                            style={{ background: "#fef2f2", color: "#dc2626", border: "none", borderRadius: "8px", padding: "6px 12px", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="mobile-cards" style={{ display: "none", flexDirection: "column", gap: "12px" }}>
              {inquiries.map((item, idx) => (
                <div key={item.id} style={{ background: "white", borderRadius: "16px", border: "1px solid #f1f5f9", padding: "16px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px", gap: "8px" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "11px", fontWeight: "700", color: "#cbd5e1" }}>#{idx + 1}</span>
                        <h3 style={{ fontWeight: "800", color: "#0f172a", fontSize: "15px", margin: 0 }}>{item.name}</h3>
                      </div>
                      <p style={{ color: "#64748b", fontSize: "13px", marginTop: "2px" }}>{item.email}</p>
                    </div>
                    <select value={item.status} onChange={(e) => updateStatus(item.id, e.target.value)}
                      style={{ fontSize: "11px", fontWeight: "700", padding: "5px 10px", borderRadius: "8px", border: "none", cursor: "pointer", flexShrink: 0, ...statusStyle(item.status) }}>
                      <option value="pending">Pending</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                  <div style={{ background: "#f8fafc", borderRadius: "10px", padding: "12px", marginBottom: "8px" }}>
                    <p style={{ fontSize: "10px", fontWeight: "700", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "3px" }}>Media Outlet</p>
                    <p style={{ fontSize: "13px", fontWeight: "600", color: "#374151", margin: 0 }}>{item.media_outlet}</p>
                  </div>
                  <div style={{ background: "#f8fafc", borderRadius: "10px", padding: "12px", marginBottom: "12px" }}>
                    <p style={{ fontSize: "10px", fontWeight: "700", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "3px" }}>Message</p>
                    <p style={{ fontSize: "13px", color: "#374151", lineHeight: "1.5", margin: 0 }}>{item.message}</p>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "12px", color: "#94a3b8", fontWeight: "600" }}>📅 {new Date(item.created_at).toLocaleDateString()}</span>
                    <button onClick={() => deleteInquiry(item.id)}
                      style={{ background: "#fef2f2", color: "#dc2626", border: "none", borderRadius: "8px", padding: "7px 14px", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}>
                      🗑 Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}