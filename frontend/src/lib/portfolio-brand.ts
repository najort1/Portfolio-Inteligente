export const PORTFOLIO_PREVIEW = {
  url: "/images/default-project-cover.png",
  width: 1672,
  height: 941,
};

export function ownerInitials(ownerName?: string | null): string {
  return ownerName?.trim().split(/\s+/, 2).map((part) => part.charAt(0)).join("").toUpperCase() || "";
}
