import { ACTIVE_STATUS, c, f, officeField, opt, WEEKDAYS } from "../helpers";
import type { ColumnDef, FormDef, PageDef } from "../types";
import type { Row } from "@/lib/util";

const weekday = (row: Row) => {
  const day = row.collectionDay;
  return typeof day === "number" ? (WEEKDAYS[day]?.label ?? "") : String(day ?? "");
};

const samityColumns: ColumnDef[] = [
  c("office.name", "Office"),
  c("name", "Samity", "text", { render: (row) => `${row.code ?? ""} - ${row.name ?? ""}` }),
  c("collectionType", "CollectionType"),
  c("employee.name", "Employee Name"),
  c("address", "Address"),
  c("collectionDay", "Coll day", "text", { render: weekday }),
  c("collectionDate", "Coll Date", "date"),
  c("openingDate", "Opening Date", "date"),
  c("status", "Status", "text", { render: (row) => (row.status === "drop" ? "Drop" : "Active") }),
  c("samityType", "Samity Type"),
  c("centerTime", "Center Time"),
  c("centerChief", "Center Chief"),
  c("assoCenterChief", "Asso Center Chief"),
  c("panelMember", "Panel Member"),
];

/** Address block shared by Samity and Member forms: Country → Division → District → Upzilla → Union → Village. */
export const addressFields = (prefix = "", detailsKey = "address", detailsLabel = "Samity Address") => {
  const k = (name: string) => `${prefix}${name}`;
  return [
    f.select(k("countryId"), "Country", "geo/countries", { required: true }),
    f.select(k("divisionId"), "Division", "geo/divisions", { dependsOn: k("countryId") }),
    f.select(k("districtId"), "District", "geo/districts", { dependsOn: k("divisionId") }),
    f.select(k("upazilaId"), "Upzilla", "geo/upazilas", { dependsOn: k("districtId"), required: true }),
    f.select(k("unionId"), prefix ? "Union" : "UnionCode", "geo/unions", { dependsOn: k("upazilaId") }),
    f.select(k("villageId"), "Village / Street", "geo/villages", { dependsOn: k("unionId") }),
    f.text(k("zipCode"), "Zip Code"),
    f.text(k(detailsKey), detailsLabel, prefix ? { required: true, placeholder: "House/Holding No, Road No, Village Name, Post office etc.", span: 8 } : { span: 8 }),
  ];
};

const samityForm = (admin: boolean): FormDef => ({
  title: "Samity Create",
  editTitle: "Samity Edit",
  columns: 3,
  sections: [
    {
      fields: [
        ...(admin ? [officeField("Office", { required: true, span: 12 })] : []),
        f.select("centerType", "CenterType", "lookups/center-type", { default: "samity", emptyLabel: false, span: 12 }),
        f.text("code", "Samity Code", { readOnly: true, help: "Generated when the samity is saved." }),
        f.select("samityType", "Samity Type", "lookups/samity-type", { default: "female", emptyLabel: false }),
        f.text("name", "Samity Name", { required: true, span: 4 }),
        f.select("collectionType", "Samity Collection Type", "lookups/collection-type", { default: "R", emptyLabel: false, span: 8 }),
        f.select("locationId", "Location", "working-area-logs"),
        admin
          ? f.select("employeeId", "Employee", "employees", { dependsOn: "officeId" })
          : f.select("employeeId", "Employee", "employees"),
        f.choice("collectionDay", "Collection Day", WEEKDAYS, { default: 0, emptyLabel: false }),
        f.date("collectionDate", "Collection Date"),
        f.date("openingDate", "Opening Date", { default: "businessDate" }),
        f.time("centerTime", "Center Time"),
        f.choice("status", "Status", [opt("active", "Active"), opt("drop", "Drop")], { editOnly: true, emptyLabel: false }),
        f.text("centerChief", "Center Chief", { editOnly: true }),
        f.text("assoCenterChief", "Asso Center Chief", { editOnly: true }),
        f.text("panelMember", "Panel Member", { editOnly: true }),
      ],
    },
    { title: "Address", fields: addressFields() },
  ],
});

export const officesPages: PageDef[] = [
  {
    kind: "crud",
    route: "/offices",
    api: "offices",
    crumbs: ["Office", "Index"],
    list: {
      title: "Office List",
      columns: [
        c("code", "Code"),
        c("name", "Name"),
        c("level", "Level"),
        c("firstLevel.code", "First"),
        c("secondLevel.code", "Second Level"),
        c("thirdLevel.code", "Third Level"),
        c("fourthLevel.code", "Fourth"),
        c("operationStartDate", "Op Start", "date"),
        c("location", "Location"),
        c("address", "Address"),
        c("postCode", "Post Code"),
        c("email", "Email"),
        c("phone", "Phone"),
        c("union.name", "Union"),
        c("investor.name", "Investor"),
      ],
    },
    form: {
      title: "Office Create",
      columns: 2,
      sections: [
        {
          columns: 1,
          fields: [
            f.ac("parentId", "Parent Code", "offices", { placeholder: "Type a parent code or name to get auto suggest", span: 6 }),
            f.text("code", "Code", { required: true, span: 6 }),
            f.text("name", "Name", { required: true, span: 6 }),
            f.date("operationStartDate", "Operation Start Date", { span: 6 }),
            f.area("address", "Address", { span: 6 }),
            f.text("postCode", "Post Code", { span: 6 }),
            f.ac("unionId", "Union", "geo/unions", { placeholder: "Select an Option", span: 6 }),
            f.text("email", "Email", { type: "email", span: 6 }),
            f.text("phone", "Phone", { span: 6 }),
            f.select("investorId", "Investor", "investors", { span: 6 }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/offices/samities",
    api: "centers",
    crumbs: ["Center", "Index"],
    list: {
      title: "Samity List",
      canDelete: false,
      filters: [f.select("employeeId", "Employee", "employees"), f.choice("collectionDay", "CollectionDay", WEEKDAYS)],
      columns: samityColumns,
    },
    form: samityForm(false),
  },
  {
    kind: "crud",
    route: "/offices/samities-branch",
    api: "centers?scope=admin",
    crumbs: ["Center", "IndexBranch"],
    list: {
      title: "Samity List",
      canDelete: false,
      filters: [f.select("employeeId", "Employee", "employees"), f.choice("collectionDay", "CollectionDay", WEEKDAYS)],
      columns: [...samityColumns, c("category.name", "Category Name")],
    },
    form: samityForm(true),
  },
  {
    kind: "crud",
    route: "/offices/employees",
    api: "employees",
    crumbs: ["Employee", "Index"],
    list: {
      title: "Employee List",
      canDelete: false,
      search: { label: "EmployeeCode", placeholder: "Employee Code" },
      columns: [
        c("code", "Employee Code"),
        c("office.code", "Office Code"),
        c("name", "Employee Name"),
        c("guardianName", "Guardian Name"),
        c("address", "Emp Address"),
        c("phone", "Phone No"),
        c("email", "Email"),
        c("gender", "Gender"),
        c("birthDate", "Birth Date", "date"),
        c("designation.name", "Designation"),
        c("joiningDate", "Br.Joining Date", "date"),
        c("status", "Employee Status"),
      ],
    },
    form: {
      title: "Add Employee",
      columns: 2,
      sections: [
        {
          fields: [
            officeField("Office ID"),
            f.text("code", "Employee Code", { required: true }),
            f.text("name", "Employee Name", { required: true }),
            f.text("nameBn", "Employee Name (Unicode)"),
            f.select("designationId", "Designation", "designations"),
            f.text("guardianName", "Guardian Name"),
            f.text("address", "Employee Address", { required: true }),
            f.text("phone", "Phone No"),
            f.text("email", "Email", { type: "email" }),
            f.select("gender", "Gender", "lookups/gender", { required: true }),
            f.date("birthDate", "Birth Date", { required: true }),
            f.date("joiningDate", "Br.Joining Date", { required: true, default: "businessDate" }),
            f.choice("status", "Employee Status", ACTIVE_STATUS, { required: true, default: "active", emptyLabel: false }),
            f.date("releaseDate", "Release Date", { enabledWhen: (v) => v.status !== "active" }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/offices/working-area-logs",
    api: "working-area-logs",
    crumbs: ["WorkingAreaLog", "Index"],
    list: {
      title: "WorkingAreaLog List",
      columns: [
        c("program.name", "ProgramName"),
        c("workingArea", "WorkingArea"),
        c("noOfUpazila", "UP/Municipality", "text", { render: (row) => `${row.noOfUpazila ?? 0}/${row.noOfMunicipality ?? 0}` }),
        c("selfEmploymentMale", "SelfEmp.Male"),
        c("selfEmploymentFemale", "SelfEmp.FeMale"),
        c("paidEmploymentMale", "PaidEmp.Male"),
        c("paidEmploymentFemale", "PaidEmp.FeMale"),
        c("paidEmploymentOutsideMale", "PaidEmp.OutSideMale"),
        c("paidEmploymentOutsideFemale", "PaidEmp.OutSideFeMale"),
      ],
    },
    form: {
      title: "Add WorkingArea",
      saveLabel: "Create",
      columns: 3,
      sections: [
        {
          fields: [
            officeField("OfficeID"),
            f.select("programId", "Program", "member-categories"),
            f.text("workingArea", "WorkingArea"),
            f.int("noOfUpazila", "No. of Upzilla"),
            f.int("noOfMunicipality", "No. of Municipality"),
            f.int("noOfVillage", "No. of village"),
            f.int("selfEmploymentMale", "SelfEmploymentMale"),
            f.int("selfEmploymentFemale", "SelfEmploymentFeMale"),
            f.int("paidEmploymentMale", "PaidEmploymentMale"),
            f.int("paidEmploymentFemale", "PaidEmploymentFeMale"),
            f.int("paidEmploymentOutsideMale", "PaidEmploymentOutSideMale"),
            f.int("paidEmploymentOutsideFemale", "PaidEmploymentOutSideFeMale"),
            f.date("entryDate", "Entry Date", { default: "businessDate" }),
          ],
        },
      ],
    },
  },
];
