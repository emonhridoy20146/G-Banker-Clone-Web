import { MemberApprovalsPage } from "@/components/pages/members/MemberApprovalsPage";
import { MemberDetailsPage } from "@/components/pages/members/MemberDetailsPage";
import { SameAsAbove } from "@/components/pages/members/MemberFormParts";
import { ageOn } from "@/lib/format";
import type { Row } from "@/lib/util";
import { ACTIVE_STATUS, c, f, officeField, opt, ownCenterField } from "../helpers";
import { MEMBER_FILTERS, memberListFilters } from "./memberShared";
import type { ColumnDef, CrudPage, FormDef, PageDef } from "../types";
import { addressFields } from "./offices";


const married = (v: Row) => String(v.maritalStatus ?? "").toLowerCase() === "married";

/** "Member Create" — also used by Members › Edit and by Transactions › Member Correction. */
export const memberForm = (admin = false): FormDef => ({
  title: "Member Create",
  editTitle: admin ? "Member Correction" : "Member Edit",
  columns: 2,
  sections: [
    {
      fields: [
        ownCenterField("Samity", { required: true, lockedOnEdit: !admin }),
        f.select("categoryId", "Member Category", "member-categories", { required: true, lockedOnEdit: !admin }),
        ...(admin ? [f.select("groupId", "Group", "groups"), f.text("code", "Member Code", { readOnly: true })] : []),
      ],
    },
    {
      title: "Applicant's Name",
      fields: [f.text("name", "In English (According to ID)", { required: true }), f.text("nameBn", "In (Unicode)")],
    },
    {
      title: "Father's Name",
      fields: [f.text("fatherName", "In English (According to ID)", { required: true }), f.text("fatherNameBn", "In (Unicode)")],
    },
    {
      title: "Mother's Name",
      fields: [f.text("motherName", "In English (According to ID)", { required: true }), f.text("motherNameBn", "In (Unicode)")],
    },
    {
      fields: [
        f.select("maritalStatus", "Marital Status", "lookups/marital-status"),
        f.text("spouseName", "Spouse Name", { visibleWhen: married }),
      ],
    },
    { title: "Present Address", columns: 3, fields: addressFields("presentAddress.", "details", "Address Details") },
    {
      title: "Permanent Address",
      columns: 3,
      fields: [
        f.bool("sameAsPresent", "Same As Above", { span: 12 }),
        ...addressFields("permanentAddress.", "details", "Address Details").map((x) => ({
          ...x,
          required: false,
          enabledWhen: (v: Row) => v.sameAsPresent !== true,
        })),
      ],
    },
    {
      title: "Identity Information",
      fields: [f.text("nationalId", "National ID No."), f.text("smartCardNo", "Smart Card No.")],
    },
    {
      title: "Other Identity Information",
      fields: [
        f.select("identTypeId", "IdentTypeID", "lookups/ident-type"),
        f.text("otherIdNo", "Other ID No", { visibleWhen: (v) => !!v.identTypeId && String(v.identTypeId).toLowerCase() !== "nid" }),
      ],
    },
    {
      columns: 3,
      fields: [
        f.date("birthDate", "Date of Birth", { required: true }),
        f.text("age", "Age:", { readOnly: true, help: "As On Date Age", compute: (v) => ageOn(v.birthDate, v.joiningDate) }),
        f.select("placeOfBirthId", "Place of Birth", "geo/districts"),
        f.select("citizenship", "Citizenship", "lookups/citizenship"),
        f.select("gender", "Gender", "lookups/gender", { required: true }),
        f.date("joiningDate", "Admission Date", { required: true, default: "businessDate", readOnly: !admin }),
        f.select("homeType", "Home Type", "lookups/home-type", { required: true }),
        f.select("education", "Academic Qualification", "lookups/education"),
        f.int("familyMemberCount", "Family Member", { default: 0 }),
        f.text("email", "Email", { type: "email" }),
        f.text("phone", "Contact No", { required: true }),
        f.text("familyContactNo", "Family Contact No"),
        f.text("referenceName", "Reference Name"),
        f.text("coApplicantName", "Co Applicant Name(Family Head)"),
        f.select("occupation", "Occupation", "lookups/occupation"),
        f.money("totalWealth", "Total Wealth"),
        f.choice("memberType", "Member Type", [opt("member", "Member"), opt("non_member", "Non Member")], { default: "member", emptyLabel: false }),
        f.text("tin", "TIN"),
        f.money("taxAmount", "Tax Amount"),
        f.choice("usesMfs", "Member's use any mobile financial services ?", [opt("yes", "Yes"), opt("no", "No")], { default: "no", emptyLabel: false }),
        f.select("transactionMedium", "Transaction Medium", "lookups/transaction-medium", { enabledWhen: (v) => v.usesMfs === "yes" }),
      ],
    },
    {
      fields: [
        { key: "photo", label: "Member Image(Max Size 100 kb)", type: "image", uploadPath: "photo", previewKey: "photoUrl", captureLabel: "Capture Image", transient: true },
        { key: "thumb", label: "Thumb Image(Max Size 100 kb)", type: "image", uploadPath: "thumb", previewKey: "thumbUrl", captureLabel: "Capture Thumb", transient: true },
      ],
    },
  ],
  extra: SameAsAbove,
  toBody: (body) => (body.sameAsPresent === true ? { ...body, permanentAddress: body.presentAddress } : { ...body, sameAsPresent: false }),
});

const memberListColumns: ColumnDef[] = [
  c("sl", "SL", "sl"),
  c("photoUrl", "Image", "image"),
  c("office.name", "Office Name"),
  c("code", "Code"),
  c("oldCode", "Old Code"),
  c("center.name", "Center"),
  c("group.code", "Group"),
  c("name", "Name"),
  c("spouseName", "Spouse Name"),
  c("joiningDate", "Joining Date", "date"),
  c("releaseDate", "Release Date", "date"),
  c("gender", "Gender"),
  c("category.name", "Category"),
  c("nationalId", "NID"),
  c("smartCardNo", "Smart Card"),
  c("otherIdNo", "Other ID"),
  c("phone", "Phone"),
  c("status", "Status"),
  c("memberType", "Type"),
  c("fatherName", "Father"),
  c("motherName", "Mother"),
  c("familyMemberCount", "Family Member"),
  c("familyContactNo", "Family ContactNo"),
  c("email", "Email"),
];

export const basicMemberColumns: ColumnDef[] = [
  c("sl", "SL", "sl"),
  c("photoUrl", "Image", "image"),
  c("code", "Code"),
  c("oldCode", "Old Code"),
  c("center.name", "Samity"),
  c("group.code", "Group"),
  c("name", "Name"),
  c("joiningDate", "Joining Date", "date"),
  c("releaseDate", "Release Date", "date"),
  c("gender", "Gender"),
  c("category.name", "Category"),
  c("nationalId", "NID/Birth Cert"),
  c("phone", "Phone"),
  c("status", "Status"),
  c("memberType", "Type"),
];


const passbookForm: FormDef = {
  title: "Add MemberPassBookRegister",
  columns: 2,
  sections: [
    {
      fields: [
        officeField("OfficeID", { required: true }),
        f.select("centerId", "CenterID", "centers", { dependsOn: "officeId", required: true }),
        f.ac("memberId", "Member", "members/search", { dependsOn: "centerId", required: true }),
        f.select("stockId", "Lot No.", "passbook-stocks", { dependsOn: "officeId", required: true, fill: { passbookNo: "nextNo" } }),
        f.int("passbookNo", "Member PassBook NO.", { required: true }),
        f.date("issueDate", "Issue Date", { required: true, default: "businessDate" }),
      ],
    },
  ],
};

const passbookColumns: ColumnDef[] = [
  c("office.code", "Office Code"),
  c("office.name", "Office Name"),
  c("center.code", "Samity Code"),
  c("member.code", "Member Code"),
  c("member.name", "Member Name"),
  c("stock.lotNo", "Lot No"),
  c("passbookNo", "MemberPassBook NO"),
  c("issueDate", "Issue Date", "date"),
];

export const membersPage: CrudPage = {
  kind: "crud",
  route: "/members",
  api: "members",
  crumbs: ["Member", "Index"],
  list: {
    title: "Member List",
    filters: memberListFilters,
    filterBy: MEMBER_FILTERS,
    canDelete: false,
    pageSize: 20,
    columns: memberListColumns,
  },
  form: memberForm(),
};

export const membersPages: PageDef[] = [
  {
    kind: "crud",
    route: "/members/groups",
    api: "groups",
    crumbs: ["Group", "Index"],
    list: {
      title: "Member Group List",
      columns: [c("code", "Group Code"), c("office.code", "Office Code"), c("office.name", "Office Name"), c("formationDate", "Formation Date", "date")],
    },
    form: {
      title: "Add Group",
      sections: [
        {
          columns: 1,
          fields: [
            f.text("code", "Group Code", { required: true, span: 6 }),
            f.date("formationDate", "Formation Date", { required: true, default: "businessDate", span: 6 }),
            f.choice("status", "Group Status", ACTIVE_STATUS, { required: true, default: "active", emptyLabel: false, span: 6 }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/members/passbook-stock",
    api: "passbook-stocks",
    crumbs: ["MemberPassbookStock", "Index"],
    list: {
      title: "MemberPassbook StockList",
      canDelete: false,
      columns: [
        c("office.code", "Office Code"),
        c("office.name", "Office Name"),
        c("lotNo", "Lot No."),
        c("qty", "Qty"),
        c("startingNo", "Starting No"),
        c("lastIssueNo", "Last Issue No"),
      ],
    },
    form: {
      title: "Add MemberPassBookRegister",
      editTitle: "Edit MemberPassBookStock",
      sections: [
        {
          columns: 1,
          fields: [
            officeField("OfficeID", { span: 6 }),
            f.text("lotNo", "LotNo", { required: true, span: 6 }),
            f.int("qty", "Qty", { required: true, span: 6 }),
            f.int("startingNo", "StartingNo", { required: true, span: 6 }),
            f.int("lastIssueNo", "LastIssue", { readOnly: true, span: 6 }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/members/categories",
    api: "member-categories",
    crumbs: ["MemberCategory", "Index"],
    list: {
      title: "Member Category List",
      columns: [
        c("code", "MemberCategory Code"),
        c("name", "Category Name"),
        c("admissionFee", "Admission Fee", "money"),
        c("passbookFee", "PassBook Fee", "money"),
        c("loanFormFee", "LoanForm Fee", "money"),
      ],
    },
    form: {
      title: "Add Member Category",
      sections: [
        {
          fields: [
            f.text("code", "Category Code", { required: true }),
            f.text("name", "Category Name", { required: true }),
            f.text("shortName", "Short Name"),
            f.text("nameBn", "Category Name(Unicode)"),
            f.text("savingsProductCode", "Savings Code"),
            f.money("admissionFee", "Admission Fee", { default: "0.00" }),
            f.money("loanFormFee", "Loan Form Fee", { default: "0.00" }),
            f.money("passbookFee", "Pass Book Fee", { default: "0.00" }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/members/passbooks",
    api: "passbook-registers",
    crumbs: ["MemberPassBookRegister", "Index"],
    list: {
      title: "MemberPassbook List",
      filters: [f.date("dateFrom", "Date From"), f.date("dateTo", "Date To")],
      filterBy: [opt("memberCode", "Member Code"), opt("passbookNo", "MemberPassBook NO")],
      canDelete: false,
      columns: passbookColumns,
    },
    form: passbookForm,
  },
  {
    kind: "crud",
    route: "/members/passbooks-admin",
    api: "passbook-registers",
    crumbs: ["MemberPassBookRegister", "AdminIndex"],
    list: {
      title: "MemberPassbook List",
      filters: [f.date("dateFrom", "Date From"), f.date("dateTo", "Date To")],
      filterBy: [opt("memberCode", "Member Code"), opt("passbookNo", "MemberPassBook NO")],
      addLabel: false,
      canDelete: false,
      columns: passbookColumns,
    },
    form: { ...passbookForm, editTitle: "Edit MemberPassBookRegister (Admin)" },
  },
  membersPage,
  {
    kind: "custom",
    route: "/members/approvals",
    title: "Member Approval List",
    component: MemberApprovalsPage,
  },
  {
    kind: "custom",
    route: "/members/details",
    title: "Member Details",
    component: MemberDetailsPage,
  },
  {
    kind: "crud",
    route: "/members/info",
    api: "members?view=basic",
    crumbs: ["Member", "GetOnlyMemberInfo"],
    list: {
      title: "Member List",
      filters: memberListFilters,
      filterBy: MEMBER_FILTERS,
      addLabel: false,
      canDelete: false,
      pageSize: 20,
      columns: basicMemberColumns,
    },
  },
];
