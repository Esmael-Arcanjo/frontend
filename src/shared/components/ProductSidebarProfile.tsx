import { useNavigate } from "react-router-dom";
import { useAuth } from "@/shared/auth/AuthContext";
import { UserMenu } from "@/shared/components/UserMenu";

export const ProductSidebarProfile = ({ basePath }: { basePath: string }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const onExit = () => {
    if (window.parent !== window) {
      window.parent.postMessage({ type: "LEAMSE_PRODUCT_EXIT" }, window.location.origin);
      return;
    }
    navigate("/minha-conta");
  };

  return (
    <div className="flex w-full shrink-0 justify-center p-2" data-testid="product-sidebar-profile-container">
      <UserMenu
        basePath={basePath}
        name={user?.name || ""}
        email={user?.email || ""}
        organization=""
        onExit={onExit}
        compact
      />
    </div>
  );
};
