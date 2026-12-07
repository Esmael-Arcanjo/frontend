import { Link } from "react-router-dom";

export const Logo = ({ light = false, linked = true }: { light?: boolean; linked?: boolean }) => {
  const image = (
    <img
      src="/images/Logotipofavi.png"
      alt="Xesma"
      className={`h-14 w-40 shrink-0 -translate-x-8 object-cover object-center ${light ? "brightness-0 invert" : ""}`}
    />
  );

  return linked ? (
    <Link to="/" className="flex items-center gap-2" data-testid="brand-logo">
      {image}
    </Link>
  ) : (
    <div className="flex items-center gap-2" data-testid="brand-logo">
      {image}
    </div>
  );
};