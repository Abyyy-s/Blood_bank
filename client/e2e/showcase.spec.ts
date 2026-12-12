import { expect, test, type Page } from "@playwright/test";

// Only target the disposable local showcase used by the release checks.
test.use({ baseURL: "http://127.0.0.1:8091", viewport: { width: 1440, height: 960 } });

async function signIn(page: Page, role: string) {
  await page.goto("/login");
  await page.getByRole("button", {name: new RegExp(role)}).click();
  await expect(page).toHaveURL(/\/app\/?$/);
}

async function submit(page: Page, button: string, path: string) {
  const ready = page.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/v1/" + path);
  await page.getByRole("button", {name: button, exact: true}).click();
  const response = await ready;
  expect(response.ok(), `POST ${path} returned ${response.status()}`).toBeTruthy();
  return response.json();
}

test("Hospital request → Staff approval, allocation and dispatch → Admin audit", async ({ page, browser }) => {
  await signIn(page, "Hospital Portal");
  await page.goto("/app/hospital");
  await page.getByText("Create ICU Blood Requisition").click();
  await page.getByRole("dialog").locator('input[type=number]').fill("1");
  const { request } = await submit(page, "Submit Requisition", "requests/");
  const id = request.request_id;
  const ref = "REQ-" + id;
  await expect(page.getByText(ref, {exact:true})).toBeVisible();
  const staff = await browser.newPage({baseURL:"http://127.0.0.1:8091"});
  await signIn(staff, "Staff Lead");
  await staff.goto("/app/allocate");
  await staff.getByLabel("Filter by Status").selectOption("Pending");
  await staff.getByText(ref, {exact:true}).click();
  await submit(staff, "Approve Triage", "requests/" + id + "/triage");
  await submit(staff, "Execute Deterministic FIFO Allocation", "allocations/requests/" + id + "/allocate");
  await staff.getByText("Dispatch Allocated Units").click();
  await staff.getByPlaceholder(/Life Link Express/).fill("Demo Courier");
  await staff.getByPlaceholder(/CC-TRK/).fill("TEST-" + id);
  await submit(staff, "Authorize Handover & Dispatch", "allocations/requests/" + id + "/dispatch");
  await staff.close();
  await page.reload();
  const row = page.getByRole("row").filter({hasText:ref});
  await expect(row).toContainText("DISPATCHED");
  await row.click();
  await expect(page.getByText(/No live tracking/)).toBeVisible();
  const admin = await browser.newPage({baseURL:"http://127.0.0.1:8091"});
  await signIn(admin, "Admin Lead");
  await admin.goto("/app/audit");
  await expect(admin.getByRole("row").filter({hasText:"blood_requests #" + id}).filter({hasText:"REQUISITION_DISPATCHED"})).toBeVisible();
  await admin.close();
});

test("Staff register a synthetic donor and follow a donation into inventory", async ({page}) => {
  await signIn(page, "Staff Lead");
  await page.goto("/app/donors");
  await page.getByText("Register New Donor").click();
  const phone = "0" + Date.now().toString().slice(-9);
  await page.getByPlaceholder(/Eleanor/).fill("Demo Donor");
  await page.getByPlaceholder(/555/).fill(phone);
  const {donor} = await submit(page, "Submit Registration", "donors/");
  await page.getByPlaceholder(/Search donor/).fill(phone);
  await page.getByText("#" + donor.donor_id, {exact:true}).click();
  await page.getByText("Record Vitals").click();
  await page.getByText("Submit Screening Vitals").click();
  const {donation, blood_units} = await submit(page, "Record whole blood donation", "donations/");
  await page.goto("/app/lab");
  await page.getByText("Record Lab Assay").click();
  await page.getByRole("dialog").locator('input[type=number]').fill(String(donation.donation_id));
  await submit(page, "Certify & Release Assay", "lab/tests");
  await page.goto("/app/inventory");
  const barcode = blood_units[0].unit_number;
  await page.getByPlaceholder(/Search Unit Barcode/).fill(barcode);
  const lookup = page.waitForResponse(r => r.url().endsWith("/units/" + barcode));
  await page.getByText("Find", {exact:true}).click();
  expect((await (await lookup).json()).unit.status).toBe("Available");
});
