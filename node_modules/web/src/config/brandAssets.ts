export type BrandTheme = "light" | "dark";
export type BrandLogoVariant = "horizontal" | "icon";

const LOGOS: Record<BrandTheme, Record<BrandLogoVariant, string>> = {
  light: {
    horizontal: "/images/svg/classgrid-horizontal-navy.svg",
    icon: "/images/svg/classgrid-icon-navy.svg",
  },
  dark: {
    horizontal: "/images/svg/classgrid-horizontal-white.svg",
    icon: "/images/svg/classgrid-icon-white.svg",
  },
};

export const getClassGridLogo = (
  theme: BrandTheme,
  variant: BrandLogoVariant = "horizontal",
) => LOGOS[theme][variant];
