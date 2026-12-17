import { dateRange, f, opt } from "../helpers";

/** "Filter By" options and filters of the member lists (Members, Only Members Info, Approvals, Member Correction). */
export const MEMBER_FILTERS = [opt("code", "Code"), opt("name", "Name"), opt("nationalId", "NID"), opt("phone", "Phone")];
export const MEMBER_TYPES = [opt("member", "Member"), opt("non_member", "Non-Member")];
export const memberListFilters = [...dateRange(), f.choice("type", "Type", MEMBER_TYPES, { emptyLabel: "View All" })];
