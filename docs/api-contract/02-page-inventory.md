# 02 · Page Inventory (every screen, field and label)

This is the build list for the frontend. Labels are written **exactly as in the reference**
(including its spelling quirks such as "Elegible", "Upzilla", "Alocation", "Naration", "SMS Loig") so the clone
looks the same. For every field: `Label` → `jsonKey` (type). `*` = required, `(ro)` = read-only / calculated.

Types: `text`, `int`, `money`, `rate`, `date`, `time`, `bool`, `select(<source>)`, `ac(<source>)` = autocomplete,
`file`, `textarea`. Select sources are lookup endpoints from [04-api-contract.md](04-api-contract.md) §5.

Conventions that apply to every page are in [01-system-analysis.md](01-system-analysis.md) §7.
`Web route` is the suggested Next.js path; `API` is the REST resource under `/api/v1`.

Legend for standard page kinds:
* **LIST** = filter row + grid + pager (+ `Add New` unless stated). Row actions `Edit`, `Delete` unless stated.
* **FORM** = create/edit form with `Save` and `Back to List`.
* **SHEET** = editable grid saved in one request.
* **PROC** = process page with a `Process` button and a result message.
* **RPT** = report parameter form with `View`.

---

## 0. Shell

| Screen | Web route | Content |
|---|---|---|
| Login | `/login` | User Name, Password, Login. (Not in screenshots; standard.) |
| Select Office | `/select-office` | List of offices mapped to the user; choosing one sets the current office. Shown only when the user has more than one office. |
| Top bar | layout | Logo · `{orgName}: Office: {officeCode} - {officeName}` · user dropdown: `{officeCode}, {officeName}, DashBoardDate` line, `Transaction Date:{dd Mon, yyyy} | Day:{weekday} | Last Day End:{dd Mon, yyyy} | Office: {code} - {name}`, `Logout` |
| Sidebar | layout | Home, Setup, Offices, Members, Opening Entries, Transactions, Transfers, Reports, Accounts, Process, Security, Help, Audit Log, SMS — built from `GET /auth/menu` (only permitted pages). |
| Footer | layout | `Copyright © {company} {year}` |
| Error | `/error` | "Something went wrong! Exception occured. Please contact with your administrator to fix the error." |

### Home (Dashboard) — `/` — API `GET /dashboard`

* Card 1 "Current Month Repayment Status(100K)": Recoverable, Collections, Overdue.
* Card 2 "Profit/Loss(100K)": Income, Expenditure, Profit/Loss.
* Card 3 "Current Month Progress": Admission, Disburse, Dropout.
* Card 4 "Member Statistics": Active Members, Borrowers, Waiting for Loan.
* Bar chart "Year wise Disbursement, Repayment & Savings": series Disbursement, Loan Repaid, Bad Loan, Over Due, Savings per year.
* Pie chart "Member, Borrower & Dorment Ratio": Borrowers, Dorment Members.
* Table "Overdue Classification (Arear Aging)": SL, Overdue Range, Borrowers — rows Regular Loan, 1-30 Days, 31-60 Days, 61-90 Days, 91-180 Days, 181-365 Days, More than One Year/DurationOver.
* Table "Repayment Classification": SL, Tittle, Value — rows TotalCenter, TotalMember, TotalLoanee, TotalSufalonLoanee, TotalDueLoanee, TotalDueAmount, TotalSavings, TotalDisbursement, TotalReceivable, TotalReceived.

---

## 1. Setup

### 1.1 Products — `/setup/products` — API `products`
**LIST** "Product List". Filter By [View All | Product Code | Name] + text + Search. Extra button `Product Info` (opens the Product List report). Columns: Product Code, Name, Interest Rate, Duration, Main ProductCode, Loan Inst., Interest Inst., Savings Inst., Min. Limit, Max. Limit, Int.Calc Method (F/D), Payment Frequency (D/W/M), Edit, Delete.

**FORM** "Product Create" `/setup/products/new`:
Product Code → `code` (text*) · Product Name → `name` (text*) · Product Full Name → `fullName` · Product Short Name → `shortName` · Product Name(Unicode) → `nameBn` · Product Type → `productType` (select: Loan, Savings) · SC Rate → `scRate` (rate) · Duration → `duration` (int) · MainProductCode → `mainProductCode` · MainItemName → `mainItemName` · Loan Installment → `loanInstallmentFactor` (decimal 6) · SC Installment → `scInstallmentFactor` (decimal 6) · Savings Installment → `savingsInstallment` (money, 0.00) · Min Limit → `minLimit` (money) · Max Limit → `maxLimit` (money) · SC Calculation Method → `scCalcMethod` (select: Declined=`D`, Flat=`F`) · Payment Frequency → `paymentFrequency` (select: Weekly=`W`, Monthly=`M`, Daily=`D`) · Insurance ItemCode → `insuranceItemCode` · Insurance ItemRate → `insuranceItemRate` (rate, 0.00) · Grace Period → `gracePeriod` (int, 0) · Sub Main Category → `subMainCategory` · Late Fee Percentage → `lateFeePercentage` (rate, 0.00).

### 1.2 Investors — `/setup/investors` — API `investors`
**LIST** "Investor List": Investor Code, Investor Name, Edit, Delete.
**FORM** "Investor Create": Investor Code → `code`*, Investor → `name`*.

### 1.3 Purposes — `/setup/purposes` — API `purposes`
**LIST** "Purpose List": Filter By + text. Columns Purpose Code, Purpose Name, Edit, Delete.
**FORM** "Add Purpose": Purpose Code → `code`*, Purpose Name → `name`*, Main Sector → `mainSector`, Main Sector Name → `mainSectorName`, Sub Sector → `subSector`, Sub Sector Name → `subSectorName`.

### 1.4 Account Mapping — `/setup/account-mapping` — API `office-account-map`
"Set AccChart". Select Office* → `officeId` (select offices) · First Level (select, default SELECT ALL) · Second Level · Third Level (cascading chart levels) · button `View List` (orange).
Result: two lists side by side — **Available AccChart List** and **Assigned AccChart List**, each with header checkbox, SL, Code, AccChart Name. Buttons between them: `Add >>` (green), `<< Remove` (orange). Add/remove acts on ticked rows immediately.

### 1.5 Holiday(All Branch) — `/setup/holidays` — API `holidays`
"Specific Holiday Create(All Branch)": Holiday Type → `holidayType` (select: Govt. Holiday, Weekly Holiday, Special Holiday) · Business Date → `holidayDate` (date*) · Description → `description` · Save · Back to List (LIST: Holiday Date, Type, Description, Office, Delete).

### 1.6 Catalog-only pages (in the permission catalog, no screenshot)
Application Settings, Schedulers, FamilyGrace, Time Setup, Approve Ceilling, Product Mapping, Designation, Holidays (per branch). Backend ships simple CRUD for `designations`, `approval-ceilings`, `product-account-map`, `settings`; the frontend adds a plain LIST+FORM for each (phase 2).

---

## 2. Offices

### 2.1 Offices — `/offices` — API `offices`
**LIST** "Office List": Code, Name, Level, First (Level), Second Level, Third Level, Fourth, Op Start, Location, Address, Post Code, Email, Phone, Union, Investor, Edit, Delete.
**FORM** "Office Create": Parent Code → `parentId` (ac offices; placeholder "Type a parent code or name to get auto suggest") · Code → `code`* · Name → `name`* · Operation Start Date → `operationStartDate` (date) · Address → `address` (textarea) · Post Code → `postCode` · Union → `unionId` (searchable select geo/unions, "Select an Option") · Email → `email` · Phone → `phone` · Investor → `investorId` (select investors).
Level is derived: parent level + 1.

### 2.2 Samitys — `/offices/samities` — API `centers`
**LIST** "Samity List": filters Employee (select), CollectionDay (select), Search. Columns Office, Samity, CollectionType, Employee Name, Address, Coll day, Coll Date, Opening Date, Status (Active/Drop), Samity Type, Center Time, Center Chief, Asso Center Chief, Panel Member, Edit.
**FORM** "Samity Create": CenterType → `centerType` (select: Samity) · Samity Code → `code` (ro, next number of the office, 4 digits) · Samity Type → `samityType` (select: Female, Male, Mixed) · Samity Name → `name`* · Samity Collection Type → `collectionType` (select: Regular=`R`, Special=`S`) · Location → `locationId` (select) · Employee → `employeeId` (select employees of office) · Collection Day → `collectionDay` (select Saturday…Friday) · Collection Date → `collectionDate` (date) · Opening Date → `openingDate` (date) · Center Time → `centerTime` (time).
Section **Address**: Country* → `countryId` (Bangladesh) · Division → `divisionId` · District → `districtId` · Upzilla* → `upazilaId` · UnionCode → `unionId` · Village / Street → `villageId` · Zip Code → `zipCode` · Samity Address → `address`.
Edit form additionally: Status, Center Chief, Asso Center Chief, Panel Member (member ac).

### 2.3 Samitys(Branch) — `/offices/samities-branch` — API `centers?scope=admin`
Same list as 2.2 plus a `Category Name` column; create form identical ("Samity Create", admin version lets the user act for any mapped office).

### 2.4 Employees — `/offices/employees` — API `employees`
**LIST** "Employee List": search EmployeeCode. Columns Employee Code, Office Code, Employee Name, Guardian Name, Emp Address, Phone No, Email, Gender, Birth Date, Designation, Br.Joining Date, Employee Status, Edit.
**FORM** "Add Employee": Office ID → `officeId` (select) · Employee Code* → `code` · Employee Name* → `name` · Employee Name (Unicode) → `nameBn` · Designation → `designationId` (select) · Guardian Name → `guardianName` · Employee Address* → `address` · Phone No → `phone` · Email → `email` · Gender* → `gender` (select Female, Male) · Birth Date* → `birthDate` · Br.Joining Date* → `joiningDate` · Employee Status* → `status` (select Active, Inactive) · Release Date → `releaseDate` (enabled only when not Active).

### 2.5 Working Log Info — `/offices/working-area-logs` — API `working-area-logs`
**LIST** "WorkingAreaLog List": ProgramName, WorkingArea, UP/Municipality, SelfEmp.Male, SelfEmp.FeMale, PaidEmp.Male, PaidEmp.FeMale, PaidEmp.OutSideMale, PaidEmp.OutSideFeMale, Edit, Delete.
**FORM** "Add WorkingArea" (button `Create`): OfficeID → `officeId` · Program → `programId` (select member categories) · WorkingArea → `workingArea` · No. of Upzilla → `noOfUpazila` (int) · No. of Municipality → `noOfMunicipality` · No. of village → `noOfVillage` · SelfEmploymentMale → `selfEmploymentMale` · SelfEmploymentFeMale → `selfEmploymentFemale` · PaidEmploymentMale → `paidEmploymentMale` · PaidEmploymentFeMale → `paidEmploymentFemale` · PaidEmploymentOutSideMale → `paidEmploymentOutsideMale` · PaidEmploymentOutSideFeMale → `paidEmploymentOutsideFemale` · Entry Date → `entryDate`.

---

## 3. Members

### 3.1 Member Groups — `/members/groups` — API `groups`
**LIST** "Member Group List": Group Code, Office Code, Office Name, Formation Date, Edit, Delete.
**FORM** "Add Group": Group Code* → `code` · Formation Date* → `formationDate` · Group Status* → `status` (select Active, Inactive).

### 3.2 Member PassBook Stock — `/members/passbook-stock` — API `passbook-stocks`
**LIST** "MemberPassbook StockList": Office Code, Office Name, Lot No., Qty, Starting No, Last Issue No, Edit.
**FORM** "Add MemberPassBookRegister": OfficeID → `officeId` · LotNo → `lotNo`* · Qty → `qty` (int*) · StartingNo → `startingNo` (int*) · LastIssue → `lastIssueNo` (ro).

### 3.3 Member Categories — `/members/categories` — API `member-categories`
**LIST** "Member Category List": MemberCategory Code, Category Name, Admission Fee, PassBook Fee, LoanForm Fee, Edit, Delete.
**FORM** "Add Member Category": Category Code → `code`* · Category Name → `name`* · Short Name → `shortName` · Category Name(Unicode) → `nameBn` · Savings Code → `savingsProductCode` · Admission Fee → `admissionFee` (money) · Loan Form Fee → `loanFormFee` · Pass Book Fee → `passbookFee`.

### 3.4 MemberPassbook — `/members/passbooks` — API `passbook-registers`
**LIST** "MemberPassbook List": Date From, Date To, Filter By, text, Search. Columns Office Code, Office Name, Samity Code, Member Code, Member Name, Lot No, MemberPassBook NO, Issue Date, Edit.
**FORM** "Add MemberPassBookRegister": OfficeID* · CenterID* → `centerId` · Member* → `memberId` (ac members of center) · Lot No.* → `stockId` (select lots of office) · Member PassBook NO.* → `passbookNo` (int; defaults to lot's next number) · Issue Date* → `issueDate`.

### 3.5 MemberPassbookAdmin — `/members/passbooks-admin`
Same list without `Add New`; `Edit` opens the admin edit (may change number/lot after posting).

### 3.6 Members — `/members` — API `members`
**LIST** "Member List": Date From, Date To, Type [View All | Member | Non-Member …], Filter By [View All | Code | Name | NID | Phone], text, Search. Columns SL, Image, Office Name, Code, Old Code, Center, Group, Name, Spouse Name, Joining Date, Release Date, Gender, Category, NID, Smart Card, Other ID, Phone, Status, Type, Father, Mother, Family Member, Family ContactNo, Email, Edit.

**FORM** "Member Create" `/members/new`:
* Samity* → `centerId` (select) · Member Category* → `categoryId` (select)
* **Applicant's Name**: In English (According to ID)* → `name` · In (Unicode) → `nameBn`
* **Father's Name**: In English (According to ID)* → `fatherName` · In (Unicode) → `fatherNameBn`
* **Mother's Name**: In English (According to ID)* → `motherName` · In (Unicode) → `motherNameBn`
* Marital Status → `maritalStatus` (select lookup `marital-status`); when married the edit form shows Spouse Name → `spouseName`
* **Present Address**: Country* → `presentAddress.countryId` · Division → `.divisionId` · District → `.districtId` · Upzilla* → `.upazilaId` · Union → `.unionId` · Village / Street → `.villageId` · Zip Code → `.zipCode` · Address Details* → `.details` (placeholder "House/Holding No, Road No, Village Name, Post office etc.")
* Checkbox **Same As Above** (copies present → permanent)
* **Permanent Address**: same eight fields under `permanentAddress`
* **Identity Information**: National ID No. → `nationalId` · Smart Card No. → `smartCardNo`
* **Other Identity Information**: IdentTypeID → `identTypeId` (select lookup `ident-type`: জাতীয় পরিচয়পত্র (NID), Birth Certificate, Passport, Driving Licence …); when not NID an Other ID No → `otherIdNo`
* Date of Birth* → `birthDate` · Age: (ro, "As On Date Age") · Place of Birth → `placeOfBirthId` (select districts) · Citizenship → `citizenship` (select lookup) · Gender* → `gender` · Admission Date* → `joiningDate` (ro = business date) · Home Type* → `homeType` (select lookup) · Academic Qualification → `education` (select lookup) · Family Member → `familyMemberCount` (int, 0) · Email → `email` · Contact No* → `phone` · Family Contact No → `familyContactNo` · Reference Name → `referenceName` · Co Applicant Name(Family Head) → `coApplicantName` · Occupation → `occupation` (select lookup) · Total Wealth → `totalWealth` (money) · Member Type → `memberType` (select: Member, Non Member) · TIN → `tin` · Tax Amount → `taxAmount`
* "Member's use any mobile financial services ?" → `usesMfs` (select Yes/No) · Transaction Medium → `transactionMedium` (select lookup: bKash, Nagad, Rocket …)
* Member Image(Max Size 100 kb) → `photoFileId` (file + `Capture Image` webcam button + preview) · Thumb Image(Max Size 100 kb) → `thumbFileId` (file + `Capture Thumb` + preview)
* `Save`

### 3.7 Member Approvals — `/members/approvals` — API `members?status=pending`, `POST members/{id}/approve`
"Member Approval List": Filter By, text, Search. Columns SL, Image, Code, Samity, Group, Name, Joining Date, Gender, Category, NID, Smart Card, Phone, Type, AdmissionFee, PassBookFee, LoanFormFee, `Approval` (button per row; fees are editable before approving).

### 3.8 Member Details — `/members/details` — API `members/{id}/details/*`
"Member Details": Samity Name (select) · Member (ac). Accordion panels (old panels *Family Information, Home Information, Land Information, Asset Information* are legacy and collapsed; build the five "New" ones):

1. **Family Information New (পরিবারে সদস্যদের তথ্য)** — row form + grid. FamilyMemNames → `name` · FamilyMemAges → `age` · FamilyMemGenders → `gender` · FamilyMemRelationships → `relation` (select Son, Daughter, Husband, Wife, Father, Mother …) · FamilyMemOccupations → `occupation` · checkboxes Letter Writing, Address Writing, Finished Class Five, Drop Before Class Five, Studying, Signature Ability → `canWriteLetter, canWriteAddress, finishedClassFive, droppedBeforeFive, studying, canSign` · NationalId No → `nationalId` · Mobile No → `mobile` · Marital Status → `maritalStatus` · Second Occupation → `secondOccupation` · Physical Disability (chk) → `disabled` · Non-resident/Social Security → `socialSecurity` · `Save`. Grid: Name, AgeN, GenderN, Relation, Ocupation, NID, MobileNo, Marital Status, OccU 2, Physical Disability, Edit, Delete.
2. **Home Information New (বাড়ি ও বসতভিটার অবস্থা)** — wall material checkboxes: Pathkhari, Bash, Schan, Paka, Mati, Tin, Others → `wallMaterials[]`; roof checkboxes: Tin, Schan, Khar, Tin and Schan, Others → `roofMaterials[]`; বাড়ির মালিকানা radio: নিজের / অন্যের / খাস জমির উপর / অন্যের জমির উপর → `ownership`; নিজের হলে বসতভিটার পরিমান শতাংশ কত? → `homesteadDecimal`; বাড়িতে কয়টি ঘর আছে? → `houseCount`; মূল ঘরের কক্ষ সংখ্যা কত? → `mainHouseRooms`; বাড়িতে অন্য কি ঘর আছে? → `otherHouses`; বাড়ি তৈরির উপাদান: ছাদ/চালা/ছাউনি → `roofNote`, দেয়াল → `wallNote`, মেঝে → `floorNote`. Save, Cancel.
3. **Land Information New** — checkboxes Land Vita, Land Krishi, Land Bagan, Land Pukur, Land Onabadi, Land Bondhok Deya, Land Borga Deya, Land Bondhok Neya, Land Borga Neya, Khash Land → `landTypes[]`; Borga Condition → `borgaCondition`. Save, Cancel.
4. **Asset Information New (জমি ও সম্পদের তথ্য)** — numbers Cow, Goat, Sheep, Duck, Hen, Others (livestock) → `cow, goat, sheep, duck, hen, otherLivestock`; Bed, Chair, Table, Cycle, Radio, Ornament, Others → `bed, chair, tableCount, cycle, radio, ornament, otherAsset`; কৃষি জমির পরিমান শতাংশ → `agriLandDecimal`; ঘের/পুকুর থাকলে জমির পরিমান শতাংশ → `pondLandDecimal`; পরিত্যাক্ত বা অনুর্বর বা অন্য কাজে ব্যবহৃত জমির পরিমান → `fallowLandDecimal`. Save, Cancel.
5. **Other Information New (অন্যান্য তথ্য)** — খাবার পানির উৎস radio: টিউবয়েল, নদী, খাল, পুকুর, ফিল্টার, পিএসএফ, বৃষ্টির পানি, সাপ্লাই, অন্যান্য → `waterSource`; ল্যাট্রিন আছে? হ্যা/না → `hasLatrine`. Save, Cancel.

### 3.9 Only Members Info — `/members/info` — API `members?view=basic`
Read-only "Member List": Date From, Date To, Type, Filter By, text. Columns SL, Image, Code, Old Code, Samity, Group, Name, Joining Date, Release Date, Gender, Category, NID/Birth Cert, Phone, Status, Type.

---

## 4. Opening Entries

### 4.1 Savings Account Opening — `/opening/savings-accounts` — API `savings-accounts`
**LIST** "Savings AccountOpening List": Office Code, Samity Code, Member Code, Product Code, NoOfAccount, Opening Date, Sav. Inst., Interest Rate, Matured Date, IsActive, Edit, Delete. Buttons `Add New`, `PostToLedger`.
**FORM** "Add SavingsAccount": Office → `officeId` · Samity → `centerId` · Member → `memberId` (ac) · Product → `productId` (select savings products) · NoOf Account → `accountNo` (ro, next for member+product) · Interest Rate → `interestRate` (ro from product) · Savings Installment → `savingsInstallment` (money) · Ref_Employee → `refEmployeeId` (ac employees).
Nominee rows: Select (chk), Nominee Name → `nominees[].name`, Father's Name → `.fatherName`, Relation → `.relation`, Address → `.address`, Alocation (%) → `.allocation` (default 100); `+` adds a row, bin deletes ticked rows; total must be 100. Button `+Save`.

### 4.2 Savings Installment Update — `/opening/savings-installments` — API `savings-accounts?view=summary`, `PATCH savings-accounts/{id}`
"SavingsInstallment Update List": Filter By, text. Columns Office, Samity, Member, Product, NoOfAccount, Tr. Date, Opening Date, Deposit, Withdrawal, Int. Rate, Sav Inst., Cum. Int., Monthly Int., Penalty, Mat Date, Cl Date, Edit, Delete. Edit changes instalment / opening balances only.

### 4.3 CUM Mis — `/opening/cum-mis` — API `cum-mis`
**LIST** "Cummulative MIS List": Office Code, Samity Code, Product Code, CumMisItem Name, Entry Date, NoOfLoanee, UpToLoanDis, UptoDisbursement, UpToRecovery, UptoAdmission, UpToDropOut, UptoFullyRepaid, UptoDeposit, UptoInterest, uptowithdrawal, WriteOffLoan, WriteOffInterest, Edit, Delete.
**FORM**: Office → `officeId` · Center → `centerId` · Product → `productId` · ReportItem → `reportItem` (select lookup `cum-mis-item`) · Investor → `investorId` (ro default 01 - Loan Program) · Gender → `gender` · No.Of Loanee → `noOfLoanee` · No.Of Loan → `noOfLoan` · UptoDisbursement → `uptoDisbursement` · UpToRecovery → `uptoRecovery` · UptoAdmission → `uptoAdmission` · UpToDropOut → `uptoDropout` · UptoFullyRepaid → `uptoFullyRepaid` · UptoDeposit → `uptoDeposit` · UptoInterest → `uptoInterest` · uptowithdrawal → `uptoWithdrawal` · WriteOffLoan → `writeOffLoan` · WriteOffInterest → `writeOffInterest` · MIS Date → `misDate`.

### 4.4 CUM Ais — `/opening/cum-ais` — API `cum-ais`
**LIST** "Cummulative AIS List": Office Code, Acc Code, Voucher No, Entry Date, ReconPurpose Code, Debit, Credit, VoucherType, Edit, Delete.
**FORM**: OfficeID → `officeId` · AccCode → `accountId` (select) · ReconPurposeCode → `reconPurposeCode` (select lookup) · VoucherType → `voucherType` (select Debit, Credit) · VoucherNo → `voucherNo` · Reference → `reference` · Debit → `debit` · Credit → `credit` (the side not chosen is disabled) · Naration → `narration` · AISDate → `aisDate`.

### 4.5 MRA Entry › Welfare Activities — `/opening/mra/welfare` — API `mra/welfare-activities`
**LIST** "Welfare Activity List": Date, MicroCredit, OtherActivities, OwnFund, Donation, OtherSource, AreaCovered, NoOfBeneficiaries, Duration, AcitivityExpenditure, Surplus, Edit, Delete.
**FORM** "Welfare Activity Details": Date → `activityDate` · Name of Activity → `activityName` (select lookup) · Surplus from Microfinance → `surplusMicrofinance` · Surplus from Other Activities → `surplusOther` · Own Fund → `ownFund` · Donation → `donation` · Other Source → `otherSource` · Covering Area → `coveringArea` · Number of Beneficiaries → `beneficiaries` · Duration of Activities → `duration` · Expenditure for the welfare Activity → `expenditure` · Surplus/Deficit from Activity → `surplusDeficit`.

### 4.6 MRA Entry › Remittance Activities — `/opening/mra/remittance` — API `mra/remittance-activities`
**LIST** "Remittance Activity List": NoOfClient, TransactionDate, RemittedAmount, Commission, LinkedBank, Remark, Edit, Delete.
**FORM** "Remittance Activity": No. of Client → `noOfClient` · Remitted Amount → `remittedAmount` · Commission from Remittance → `commission` · Linked Bank → `linkedBank` · Remark → `remark` (textarea) · TransactionDate → `transactionDate`.

### 4.7 MRA Entry › Training Summary — `/opening/mra/training` — API `mra/training-summaries`
**LIST** "Training Summery": TrainingType, TrainingDate, NoOfParticipants, CourseName, CostGeneralFund, CostMicroFinance, CostDonation, OtherCostSource1, CostAmount1, OtherCostSource2, CostAmount2, OtherCostSource3, CostAmount3, Edit, Delete.
**FORM** "Training Summary": Training Type → `trainingType` (select lookup) · TrainingDate → `trainingDate` · No Of Participants → `participants` · Course Name → `courseName` · Cost From General Fund → `costGeneralFund` · Cost From Micro Finance → `costMicroFinance` · Cost From Donation → `costDonation` · Other Cost Source 1/2/3 → `otherCostSource1..3` · Cost Amount 1/2/3 → `costAmount1..3`.

### 4.8 MRA Entry › MFI Info — `/opening/mra/mfi-info` — API `mra/mfi-info`
**LIST+FORM**: MFIName → `mfiName`, LicenseNo → `licenseNo`, HOAddress → `hoAddress`, HOEmail → `hoEmail`, HOWebAddress → `hoWebAddress`, HOPhone → `hoPhone`.

---

## 5. Transactions

### 5.1 Disbursements

#### Loan Proposal — `/transactions/loan-proposals` — API `loans` (status `proposed`)
**LIST** "Loan Proposal List": Filter By, text. Columns Loan No, Office Code, Samity Code, Member Code, Product Code, LoanTerm, Purpose ID, Approve Date, PrincipalLoan, SC Rate, Loan Inst., SC Inst., Edit, Delete.
**FORM** "Add Loan Proposal" (member photo and signature previews on the right):
Office ID → `officeId` · Samity ID → `centerId` (select, "Select All") · Member → `memberId` (ac) · Frequency Mode → `frequencyMode` (select D/W/M) · Product Main → `mainProductCode` (select) · Sub Main Product → `subMainCategory` (select) · Product ID → `productId` (select, filtered by the three above) · InvestorID → `investorId` (ro, office investor) · Loan Term → `loanTerm` (ro, next cycle of member for main product) · Purpose → `purposeId` (ac) · Disbursement Type → `disbursementType` (select: Once at a time=`full`, Partial=`partial`) · Applied Amount(Principal Loan) → `appliedAmount` (money) · Approved Amount → `approvedAmount` (ro) · Duration → `duration` (ro) · CoApplicantName → `coApplicantName` · MemberPassBook No. → `passbookRegisterId` (select) · Loan Installment → `loanInstallment` (ro) · SC Installment → `scInstallment` (ro) · TransType → `transType` (select Cash, Bank).
**Security Info**: Bank Name → `bankName` · Branch Name → `bankBranch` · Check No → `chequeNo` (enabled when Bank).
**Employment Details** table (8 ints): Self Employment › Full Time › Male/Female, Part time › Male/Female; Wage Employment › same → `employment.selfFullMale, selfFullFemale, selfPartMale, selfPartFemale, wageFullMale, wageFullFemale, wagePartMale, wagePartFemale`.
Calculation preview: `POST loans/calculate`.

#### Loan Approvals Elegible — `/transactions/loan-approvals` — API `loans?status=proposed`, `POST loans/{id}/approve`
"Loan Proposals for Approval": same columns + Purpose Code, `Approve` (dialog: approved amount, approve date = business date), `Mem.LoanDetail` (popup with the member's loan history).

#### Loan Disbursements — `/transactions/loan-disbursements` — API `loans?status=approved|disbursed`, `POST loans/{id}/disburse`
"Loan Disbursement List": Filter By, text. Columns Office Code, Samity Code, Member Info, Product Code, Purpose Name, Principal Loan, SC Rate, SC Charge, Dis.Amt.Wi.SC, Loan Inst., SC Inst., Installment Total, Insurance Amount, TransType, Bank Name, Cheque No, Cheque Issue, Ins.StartDate, Disburse Date, Status, View, Print, SMS. Button `Disbursement Info` (Disbursement Register report). Approved rows show a `Disburse` action.

#### Partial Disbursements — `/transactions/partial-disbursements` — API `loans?disbursementType=partial`, `POST loans/{id}/partial-disburse`
Filter By [main product], [View All], text. Columns Partial Amount (input), Office Code, Samity Code, Member Code, Product Code, LoanTerm, Purpose ID, Approve Date, PrincipalLoan, SC Rate, Loan Inst., SC Inst., `PartialDisburse`, `Mem.LoanDetail`, `Reject`.

### 5.2 Collections

#### Loan Collections — `/transactions/loan-collections` — API `GET collections/loan-sheet`, `POST collections/loan-sheet`
**SHEET** "Loan Collection": Samity (select) · Filter By [View All] · text · Sort By [Member Code | Member Name] [Ascending | Descending] · Search. Grid rows (one per active loan due): Member Code, Member Name, Product, Loan Term, Installment No, Loan Due, SC Due, Recoverable, **Loan Paid** (input), **SC Paid** (input), Total, Balance. Buttons `Save`, `Collection Info` (Daily Loan Collection report), `50%` (fills half of recoverable).

#### Loan And Saving Collections — `/transactions/collections` — API `GET collections/member/{memberId}`, `POST collections`
"Collections": Office, Samity, Member Code (select), Search By [View All], Search.
"Loan List": Product Name, Paid (input), Loan Paid, SC Paid, Recoverable, Balance, Installment No. "Saving List": Product Name, Deposit (input), Withdrawal (input), Balance. `Add` button puts the member's entry into the lower grid; `Total: 00.00`.
Lower grid: Samity Code, Member Code, Member Name, Product Code, Total Paid, Deposit, WithDrawal, Edit. Footer: `Save`, Total Paid, Total Deposit, Total WithDrawal, Total Recovery.

#### Special Loan Collections — `/transactions/special-loan-collections` — API `special-loan-collections`
**LIST** "Special Loan Collection List": Filter By, text. Columns Office Code, Samity Code, Member Info, Product Code, LoanTerm, TrxType, Total Paid, Loan Paid, SC Paid. Buttons `Add New`, `Collection Info`.
**FORM** "Add SpecialLoanCollection" (button `Create`): OfficeID · Samity ID · Member (ac) · ProductID → `loanId` (select member's active loans) · LoanTerm (ro) · TrxType → `transType` (select Cash, Bank) · TotalPaid → `totalPaid` (money) · LoanPaid (ro) · SC Paid (ro) · BankName → `bankAccountId` (select, when Bank) · ChequeNo → `chequeNo` · ro info: PrincipalLoan, LoanRepaid, Cumm.SC Charge, Cumm.SC Paid, LoanBal, SerBal, Fine, InstallmentNo.

#### Special Loan Collections(Rebate) — `/transactions/special-loan-rebates` — API `special-loan-collections?kind=rebate`
**LIST** "Special Loan Collection List(Transfer And Rebate)": same columns.
**FORM** "Add Special Loan Collection Rebate And Transfer": OfficeID · Samity ID · Member · ProductID → `loanId` · TrxType → `transType` (select Rebate, Transfer) · LoanTerm (ro) · TotalPaid → `totalPaid` · ro: LoanPaid, SC Paid, PrincipalLoan, LoanRepaid, Cumm.SC Charge, Cumm.SC Paid, LoanBal, SerBal · `Create`.

#### Savings Collections — `/transactions/savings-collections` — API `GET/POST collections/savings-sheet`
**SHEET** "Savings Collection": Samity, Filter By, text, Search. Grid: Member Code, Member Name, Product, No of Account, Installment, **Deposit** (input), **Withdrawal** (input), Balance. Buttons `Save`, `Collection Info` (Daily Savings Collection report), `50%`.

#### Monthly Savings Collections — `/transactions/monthly-savings-collections` — API `collections/savings-sheet?scheme=monthly`
Same sheet for monthly scheme products; extra `Append` button (adds members not yet in the sheet).

#### Special Savings Collections — `/transactions/special-savings-collections` — API `special-savings-collections`
**LIST** "Special Savings Collection List": Filter By, text. Columns Office Code, Samity Code, Member Info, Product Code, Account No., TransType, Saving Installment, Withdrawal, Penalty, MonthlyInterest, Balance. Buttons `Add New`, `Collection Info`, `Withdrawal Info`.
**FORM** "Add SpecialSavingsCollection" (photo + signature preview): OfficeID · Samity ID · Member · ProductID → `savingsAccountId` (select member's accounts) · NoOfAccount (ro) · SavingInstallment → `deposit` · Withdrawal → `withdrawal` · Penalty → `penalty` · Balance (ro) · SavingInstallment(Scheme) (ro) · TransType (Cash, Bank) · BankName · ChequeNo.

#### Miscellaneous Entry — `/transactions/miscellaneous` — API `miscellaneous-entries`
**LIST** "Miscellaneous Entry List": Office Code, Member Name, Samity Code, Product Code, Entry Date, Amount, Edit, Delete.
**FORM** "Add Miscellaneous": Office ID · Samity ID · Member · Product ID → `productId` · Amount → `amount` · Remarks → `remarks`.

### 5.3 Corrections & Others

| Menu item | Web route | API | Screen |
|---|---|---|---|
| Loan Corrections | `/transactions/corrections/loan-installments` | `corrections/loan-installments` | "Loan Installment Correction". Select Center. **Transfer From**: Member, Select Product, Select LoanTerm, Error Date (default business date), Loan Installment (ro), Int Installment (ro). **Transfer To**: Select Center, Member, Select Product, Select LoanTerm, Loan Installment, Int Installment. Save. Back to List. |
| Member Transfer(Selected Office) | `/transactions/corrections/member-transfer` | `member-transfers` | Same as Transfers › Member Transfer but target office limited to the selected office. |
| Savings Corrections | `/transactions/corrections/savings-installments` | `corrections/savings-installments` | "Saving Deposit & Withdrawal Correction". Select Center. **Transfer From**: Member, Select Product, Select No of Account, Error Date, Deposit Amount (ro), Withdrawal Amount (ro). **Transfer To**: Select Center, Member, Select Product, Select No of Account, Deposit Amount, Withdrawal Amount. Save. |
| WriteOff Declaration | `/transactions/write-offs` | `write-offs` | **LIST** "WriteOff History": DateFrom, Search. Columns Samity Code, Member Code, Member Name, Product Code, Loan Term, Principal Loan, Loan Paid, Loan Balance, Int. Charge, Int. Paid, Interest Balance, Disburse Date, Delete. **FORM** "Create WriteOffDeclaration": Office, Samity, Member, Product → `loanId`; ro: Loan Term, Disburse Date, Duration, Principal Loan, Loan Repaid, Interest Charge, Interest Paid, WriteOff Loan, WriteOff Interest. Save. |
| WriteOff Declaration(New) | `/transactions/write-offs-final` | `write-offs?stage=eligible`, `POST write-offs/{loanId}/final` | "Final Approved": Center Code, Member Code, Member Name, Product Code, Loan Term, Principal Loan, Loan Paid, Loan Balance, Int. Charge, Int. Paid, Interest Balance, Disburse Date, `Add`. |
| Close Accounts | `/transactions/account-closes` | `account-closes` | **LIST** "Close Account": Office Code, Samity Code, Member Info, Product Code, Account No., Balance. **FORM**: OfficeID, CenterID, Member, ProductID, NoOfAccount (select) → `savingsAccountId`, TransactionDate (ro), Balance (ro, paid out). Save. |
| Immature LTS | `/transactions/immature-lts` | `immature-lts` | Select Center, Member, Select Product, Select No Of Account; photo + signature; buttons `Calc Interest`, `Save`; ro fields Calc Interest, Deposit, Approve Interest (editable), Withdraw, Balance, Member Refund; grid: Cal Interest, Deposit, WithDrawal, Approve Interest, Trans Date, ThisYearInterest, Interest Rate, Withdrawal Rate, Opening Date, Scheme, Life, Collected. |
| Expire Info | `/transactions/expire-infos` | `expire-infos` | **LIST** "ExpireInfo List": Filter By, text. Columns Office Code, Samity Code, Member Code, Member Name, Expiry Name, Relation, Expire Date, Cause Of Death, Type Of Death. **FORM** "Add Expire Info": Samity ID, Member, Type Of Death* (select Gurantor, Member), Product, Relation, ExpiryName, ExpireDate, Cause Of Death. |
| SavingsBankInterestUpdate | `/transactions/savings-interest-updates` | `savings-interest-updates` | **LIST** "SavingsInterestUpdate List": Office Code, Samity Code, Member Info, Product Code, Account No, TransType, Saving Installment, Withdrawal, Penalty, Monthly Interest. **FORM** "Add SavingsInterestUpdate": OfficeID, Samity ID, Member, ProductID, TransType (select Transfer, Cash), NoOfAccount, SavingInstallment (ro), Withdrawal (ro), MonthlyInterest. |
| Disburse Corrections | `/transactions/corrections/disbursements` | `corrections/disbursements` | **LIST** "Disbursement Correction List": Disbursement Date, Member Code, Product Code, Loan term, Disburse Amount, Loan repaid. **FORM** "Disbursement Correction": **Transfer From**: Select Center, Member, Select Product, Select LoanTerm, Error Date, Disburse Amount (ro), Loan Repaid (ro). **Transfer To**: Select Center, Member, Select Product. Save. |
| Savings BankInterest Update(New) | `/transactions/savings-interest-sheet` | `collections/savings-interest-sheet` | **SHEET** "Savings Bank Interest (New)": Samity, Filter By, text, Search, Append; grid with Monthly Interest input; Save. |
| Accounting Correction | `/transactions/corrections/accounting` | `corrections/account-codes` | "Account Code Correction List": Date (Transaction Date), Account Code/Voucher No, Search. Columns Transaction Date, Voucher No, Voucher Type, Account Code, Account Name, Narration, ReconPurpose, Credit, Debit, Edit (change account code / amounts of a voucher line). |
| Member Correction | `/transactions/corrections/members` | `members` (admin edit) | "Member List" as 3.9 with `Edit` → admin member edit (all fields incl. samity, category, join date). Writes Member Correction Log. |
| SavingSummaryCorrection | `/transactions/corrections/savings-accounts` | `corrections/savings-accounts` | "SavingAccount Correction". **Transfer From**: Select Center, Member, Select Product, Select NoOfAccount, Opening Date. **Transfer To**: Select Center, Member, Select Product. Save. (+ "Saving Summary Correction List") |
| Accounting Correction (Code Add) | `/transactions/corrections/accounting-add` | `corrections/account-codes?mode=add` | Same as Accounting Correction without Narration/ReconPurpose; allows adding a line. |

---

## 6. Transfers

| Page | Web route | API | Screen |
|---|---|---|---|
| Member Transfer | `/transfers/members` | `member-transfers` | Samity Name, Group Name, Member Name (filters); grid Office, Samity, Code, Member, **New Office** (select), **New Samity** (select), **New Group** (select); Save. |
| Employee Transfer | `/transfers/employees` | `employee-transfers` | **LIST** "Employee History List": EmployeeID* (select); columns Employee Name, Office Name, Joining Date, Release Date. **FORM** "Employee History Create": OldOfficeCode (ro), EmployeeID*, New Office*, Release Date*, Joining Date*. |
| Disbursement Transfer | `/transfers/disbursements` | `disbursement-transfers` | "Transfer Disbursement": Samity, Member. **Product**: Product Code, Tr. Product Code, Loan Term, Purpose. **Transaction**: Principal Loan (ro), Interest Charge (ro), Duration, Disburse Date, Loan Installment, Installment Start Date, Interest Installment. Save. |
| MemberCategory Transfer | `/transfers/member-categories` | `category-transfers` | **LIST** "Category Transfer": Office Code, Samity Code, Member Info, Product Code, Tr Product, MemberCategory Code, TrMemberCategory Code, Saving Balance; buttons Add New, Refresh. **FORM**: OfficeID, Samity ID, Member, MemberCategoryId (ro current), TrMemberCategoryID (select), ProductID (select), TrProductID (select), Saving Balance (ro). |

---

## 7. Reports — `/reports/{group}/{slug}` — API `GET reports`, `POST reports/{slug}/run`

Sub-menus: **Ledger, General, Daily, Weekly, Monthly, MIS(Con), MRA, PKSF** (+ "Grid View"). The full list of
report names is in [05-reports-catalog.md](05-reports-catalog.md). Every report page is an **RPT** page:
parameter form generated from the report definition (`params[]` from the API) + `View` (+ `Export`).

---

## 8. Accounts

### 8.1 Account Entries

| Page | Web route | API | Screen |
|---|---|---|---|
| Chart Of Accounts | `/accounts/chart` | `acc-charts` | **LIST** "Account Code List": Filter By, text. Columns SL, Code, Acc Name, Level, First, Second, Third, Fourth, Fifth, Transaction (Active/In Active), Office, Module, Note, Edit, Delete. **FORM** "Account Code Create": Parent Code → `parentCode` (ac), New Code → `code`*, Account Head → `name`*, Level → `level` (ro), Is Transaction → `isTransaction` (chk, default on), Nature → `nature`, Module → `module` (select Accounting, Loan, Savings), Office Level → `officeLevel` (select Branch Office, Area Office, Zone Office, Head Office), Category → `category` (select Asset, Liability, Income, Expenditure), Note → `noteId` (select notes). |
| Voucher Entries | `/accounts/vouchers` | `vouchers` | **LIST** "Voucher List" (title shows business date): Voucher No, Trx Date, Type, Description, Reference, Debit, Credit, Auto Voucher, Edit, Delete. **FORM** "Voucher Create": label "Transaction Date {business date}", Transactoin Type → `transactionType` (select Cash, Bank, Journal), Bank Account → `bankAccountId` (select, when Bank), Description* → `description`, then line editor: Voucher Type → `lines[].side` (select Debit, Credit), Account → `lines[].accountId` (ac office accounts), Debit / Credit → `lines[].amount` (other side disabled), Reference → `reference`; `Add` appends the line to a grid (Account, Debit, Credit, remove); `Save` enabled when debit = credit. |
| Reconcile Entries | `/accounts/reconcile` | `vouchers/reconcile` | Date From, Date To, Filter By, text; Select Zone (select), Type Purpose (select), Type VoucherType (select); Search; `Send`. "Voucher List": Voucher No, Trx Date, Type, Purpose, Description, Reference, Debit, Credit, Auto Voucher, Delete, `Received`. |
| Budget | `/accounts/budgets` | `budgets` | **LIST** "Budget List": SL, Year, Account Code, Amount, Edit, Delete. **FORM** "Budget Create" (`Create`): radio Financial / Program → `budgetType`, Budget Year → `budgetYear`, Date → `budgetDate`, Account Code → `accountId` (ac), Amount → `amount`. |
| BatchPosting | `/accounts/batch-posting` | `batch-postings` | "BatchFileList": BatchFileDate, BatchFileNo (select), Search; inline-editable grid with `Add`, `Save changes`, `Cancel changes`: SL, BatchNo, TRDate, OfficeCode, UnitName, AccountHead, AccountName, VoucherType, Narration, Credit, Debit, Action; 350 items per page. |
| Note Entries | `/accounts/notes` | `acc-notes` | **LIST** "Account Note List": SL, Note No, Note Name, Is Active. **FORM** "Account Note Create" (`Create`): Note No, Note Name. |
| Budget Particular | `/accounts/budget-particulars` | `budget-particulars` | "Particular Create": Particular Name, Save; grid Particular Name, Edit, Delete (same page). |
| Target Achievement | `/accounts/target-achievements` | `target-achievements` | Particular Name (select), Target Current Year, Target, Date, Product (select); Save; grid ParticularName, TargetCurrentYear, Target, Date, Product Name, Edit, Delete. |

### 8.2 Account Reports — `/accounts/reports/{slug}` — API `POST reports/{slug}/run`

Office filter block **HZAO** = Head Office (ro), Zone Office, Area Office, Office (cascading selects).

| Report | slug | Parameters | Buttons |
|---|---|---|---|
| Vouchers | `acc-vouchers` | TrxDate, TrxDateTo, Voucher Type, Voucher No, View All Voucher (chk) | View |
| AccountCodeWise Trial Balance | `acc-code-trial-balance` | Account Level, AccountCode, Date From, Date To | ViewOfficeWise, ViewAccountCodeWise |
| General Ledger | `acc-general-ledger` | HZAO, Date From, Date To, Acc Level, Account Code | View, Export |
| Cash Book | `acc-cash-book` | HZAO, Date From, Date To, Acc Level | View, P_View |
| Reconcile Report | `acc-reconcile` | Date From, Date To | View |
| Cash At Bank | `acc-cash-at-bank` | HZAO, Date From, Date To, Acc Level | View |
| Clean Cash Book | `acc-clean-cash` | HZAO, Date, Acc Level | View |
| Trial Balance | `acc-trial-balance` | HZAO, Date From, Date To, Acc Level, Except HeadOffice, Except ProjectOffice | View |
| Trial Balance(Office) | `acc-trial-balance-office` | Office, Date From, Date To, Acc Level | View |
| Trial Balance(Admin Cost) | `acc-trial-balance-admin` | HZAO, Date From, Date To, Acc Level, Except HeadOffice | View |
| Target Acheivement Report | `acc-target-achievement` | HZAO (Branch Office), Year, Month | View |
| Receive Payment | `acc-receive-payment` | Head Office, radio Zone Wise / Program-Project, Zone, Area, Office, Date From, Date To, Acc Level, Except HeadOffice, Except ProjectOffice | View |
| Receive Payment(Office) | `acc-receive-payment-office` | Office, Date From, Date To, Acc Level | View |
| Receive Payment(Admin Cost) | `acc-receive-payment-admin` | HZAO, Date From, Date To, Acc Level, Except HeadOffice | View |
| Income Expenditure | `acc-income-expenditure` | as Receive Payment | View |
| Income Expenditure(Office) | `acc-income-expenditure-office` | Office, Date From, Date To, Acc Level | View |
| Balance Sheet | `acc-balance-sheet` | Head Office, radio, Zone, Area, Office, Date To, Acc Level, Except HeadOffice, Except ProjectOffice | View |
| Balance Sheet(Office) | `acc-balance-sheet-office` | Office, Date To, Acc Level | View |
| Budget Report | `acc-budget` | HZAO, Date From, Date To | View |
| Weekly Cash Flow | `acc-weekly-cash-flow` | HZAO, Acc Level, Week | View |
| Statement of Affairs | `acc-statement-of-affairs` | HZAO, Date From, Date To, Acc Level | View |
| Closing Affairs | `acc-closing-affairs` | HZAO, Date From, Date To, Acc Level | View |
| Product Interest | `acc-product-interest` | HZAO, Acc Level, Account Code, Interest Rate, Date From, Date To | View |
| Note Reports | `acc-notes` | HZAO, Date To, Note | View |

---

## 9. Process — `/process/{slug}` — API `POST process/{slug}`

| Menu item | slug | Title | Inputs |
|---|---|---|---|
| Post To Ledger | `post-to-ledger` | Post To Ledger Process | BusinessDate (ro), `Process` |
| Start Work Process | `day-start` | Start Work Process | OfficeId (select), BusinessDate, `Process` |
| Add Half Yearly Saving Interest | `half-yearly-interest-add` | Half Yearly Process | `Process` |
| Manage Day Initial | `day-initials` | Manage Day Initial | BusinessDate, `Search`; grid SI No, Office Name, Delete |
| Voucher Collections | `auto-vouchers` | AutoVoucherCollection Process | `Process`, result box |
| Complete Work Process | `day-end` | Complete Work Process | `Process` |
| LLP Voucher Process | `llp-voucher` | LLP Voucher Process | Process Date, `Process`, `Preview` |
| Monthly Process | `month-closing` | Monthly Process | Process Date, `Process` |
| Year Closing | `year-closing` | Year Closing Process | `Process` |
| Half Yearly Saving Interest | `half-yearly-interest` | Half Yearly Process | `Process` |
| Pre Year Closing (catalog only) | `pre-year-closing` | Pre Year Closing | `Process` |

---

## 10. Security

| Page | Web route | API | Screen |
|---|---|---|---|
| Organization Wise Page Permission | `/security/org-pages` | `security/org-pages` | "Organization Wise Role SetUp", `Save` top and bottom. One section per menu ("Menu Name - Setup" …): grid checkbox, Page Name. Sections and pages: see catalog in [04-api-contract.md](04-api-contract.md) §7. |
| Security Permission | `/security/role-permissions` | `security/roles/{id}/permissions` | "Role Permission Setup": Security Role Name (select "Select Role"), `Save`. Per "Top Menu - X": grid Select (chk), Sub Name, Depth, Security Level (select Readonly, Full). |
| User List | `/security/users` | `users` | "Login User List", button `Add New Login`. User Name (select "Please Select") + Search. Columns User Name, Full Name, Email, Role Name, Edit, Delete. **FORM**: Employee (ac → fills User Name = employee code, Full Name), Email, Role (select), Password, Confirm Password. |
| Employee Office Mapping | `/security/employee-office-map` | `security/employee-office-map` | Head Office (select), Employee Code (text), Zone Office (select), Area Office (select), "Assigned Office List:" (checkbox list of branches under the chosen area), `Create`. |
| Change Password | `/security/change-password` | `POST auth/change-password` | "You're logged in as **{user}**." Current password, New password, Confirm new password, `Change password`. |
| Audit Trail | `/security/audit-trail` | `audit-trail` | Date From, Date To, Action (select View All, Create, Update, Delete, Login), User (select), Search. Columns Date, IP, User, Page, Action, Request Type, URL, OfficeCode, Detail. Row count 20. |
| SMS Config | `/security/sms-config` | `sms/config` | "SMS Configuration": Account SID, Auth Token, Phone No, `Create`. |
| SMS Loig | `/security/sms-log` | `sms/logs` | "SMS List": Date From, Date To, Member Code, SMS Type (select), SMS Status (select), Search. Columns Member, Sent Date, Receiver, SMS Text, Type, Status. |
| PNM Loig | `/security/payment-log` | `payment-logs` | "SMS List" (sic): Date From, Date To, Member Code, Search. Columns Center, Loan No, Date, Currency, Amount, Withheld, Payment Identity. |

## 11. Help — static

User Manual › (Core manual, Report Writing Tools) · Mobile App Download · Utility › (Report Writing Tools, Member Portal). Links/downloads configured in settings (`help.links`).

## 12. Audit Log — `/audit-log/{slug}` — API `audit-logs/{slug}`

All five pages: Date From, Date To, User (select), Office (select), Search; row count 20; read-only.

| Page | slug | Columns |
|---|---|---|
| Accounts Log ("Accounts Audit Trail") | `accounts` | Office Code, User Code, User Name, Prev. Date, Account Code, Account Name, Prev.Debit, Prev.Credit, Cur.Account Code, Cur.Account Name, Cur.Debit, Cur.Credit, Create. Date |
| Member Correc. Log ("Member Audit Trail") | `members` | Office Code, User Code, User Name, Create. Date, Samity Code, Samity Name, NewSamity Code, NewSamity Name, Member Code, Member Name, NewMember Name, Address, NewAddress, Cate.Code, NewCate.Code, Gender, NewGender, RefereeName, NewRef., NationalID, NewNationalID, Birth Date, NewBirth Date, Join Date, NewJoin Date, PhoneNo, NewPhoneNo |
| Disburse Correc. Log ("Disbursement Audit Trail") | `disbursements` | User, User Name, Office Code, OfficeName, Old Mem.Code, Member Code, Old Mem.Name, Mem.Name, Old Samity, Samity, Old Samity Name, Samity Name, Old Prod.Code, Old Prod.Name, Prod.Code, Prod.Name, Prev.DisLoan, New.DisLoan, OldDis. Date, Date |
| LoanInst. Correc. Log ("LoanInstallment Audit Trail") | `loan-installments` | User, User Name, Office Code, OfficeName, Old Mem.Code, Member Code, Old Mem.Name, Mem.Name, Samity, Samity Name, OldProduct, Old Prod.Name, Prod.Code, Prod.Name, LoanPaid, IntPaid, OldLoanPaid, OldIntPaid, OldTrx. Date, Date |
| SavingInsInst. Correc. Log ("SavingInstallmentCorrection Audit Trail") | `savings-installments` | User, User Name, Office Code, OfficeName, Old Mem.Code, Member Code, Old Mem.Name, Mem.Name, Samity, Samity Name, Old Prod.Code, Old Prod.Name, Prod.Code, Prod.Name, Deposit, Withdrawal To, Deposit To, Withdrawal, TransactionDate, Correction Date |

## 13. SMS

| Page | Web route | API | Screen |
|---|---|---|---|
| Send SMS | `/sms/send` | `POST sms/send` | Receiver (member ac or mobile number), Message (textarea with length / SMS count), `Send SMS`. (No screenshot; minimal.) |
| Send SMS(Bulk) | `/sms/bulk` | `sms/queue`, `POST sms/queue/send` | "SMS Bulk List": Office (multi-select "Nothing selected"), Search Key (placeholder "keywords"), Date From, Date To; Filter Type radio All / Not Send (default) / Success / Greetings(Configured); buttons `Filter`, `Send SMS` (red). Columns Message Details, Member Code, Mobile Number, Message Length, SMS Count(s). Row count 500. |
| SMS Report | `/sms/report` | — | Two cards: **SMS Summary** "A sms summary about to view day wise" → `/sms/report/summary`; **SMS Billing** "Manage bill no wise sms billing" → `/sms/report/billing`. |
| Sent Log SMS Summary | `/sms/report/summary` | `sms/summary` | Office (multi-select), Date From:, Date To:, `Search` (green). Columns Sent On, SMS Count. Row count 25. |

## 14. Printed report layouts seen in screenshots

* **Product List**: organisation name; title; Date, Page No.; columns Product Code, Product Name(Short), Product Name(Full), Product Type, Installment (Loan, Interest, Savings), Interest Rate, Main Item Code; signature lines Accountant, Organizer.
* **Disbursement Register**: organisation, "Office : code, name", title, Date; group "Center : code, name"; columns Member Code, Member Name, Item Code, Loan Term, Purpose Code, Disbursement, Principle Loan, Installment (Loan, Interest), User, Create Date.
* **Daily Loan Collection**: organisation, "Office Code : … Office Name : …", title, Samity Code, Samity Name, Print Date, "Page No. :Page x of y"; group "Item Code: 01.01" with "Item-wise Total"; columns Member Code, Member Name (name + phone), Loan Term, Installment (Loan, S. Charge), Due Installment (Loan, S. Charge), Principal Loan, Loan Repaid, Cum. Service (Charge, Paid), Installment Date; signatures.
* **Daily Savings Collection**: organisation, Office, title, Samity, Print Date; group "Product : 21.01, General Savings"; columns Loanee Code (code, name, phone), Item Code, No of Account, Deposit, Install., W.Drawal, B.Interest, Balance, Trans. Type, Instt. Date.
* **Accounts Reconcile**: title, Date Range, SL. No., Date, Voucher No, Type, Purpose, Description, Reference, Debit, Credit, Status; Print Date; Page x of y.
