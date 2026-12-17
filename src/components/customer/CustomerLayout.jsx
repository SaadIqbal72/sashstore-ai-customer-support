
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import CustomerSidebar from "../CustomerSidebar";

export default function CustomerLayout({ onLogout, customerContext }) {
  const navigate = useNavigate();
  const location = useLocation();

  const activePage =
    location.pathname.split("/").filter(Boolean).pop() || "overview";

  const handleNavigate = (page) => {
    navigate(`/customer/${page}`);
  };

  return (
    <div className="flex min-h-screen bg-[#080b18] text-white">
      <CustomerSidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        onLogout={onLogout}
      />

      <main className="min-w-0 flex-1">
        <Outlet context={customerContext} />
      </main>
    </div>
  );
}
