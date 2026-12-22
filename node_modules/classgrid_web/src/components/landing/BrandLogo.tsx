import { getClassGridLogo } from "../../config/brandAssets";
import { useThemeStore } from "../../store/theme.store";

interface BrandLogoProps {
  className?: string;
}

const BrandLogo = ({ className = "h-8 w-auto" }: BrandLogoProps) => {
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme);
  return <img src={getClassGridLogo(resolvedTheme)} alt="ClassGrid" className={className} />;
};

export default BrandLogo;
