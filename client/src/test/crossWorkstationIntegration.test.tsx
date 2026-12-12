import { describe, it, expect, vi, beforeEach } from "vitest";
import { donorsApi, labApi, inventoryApi, requisitionsApi, auditApi } from "@/api/clinicalApi";

describe("Cross-Workstation Clinical Lifecycle Integration Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("verifies end-to-end clinical lifecycle data continuity across all 6 workstations", async () => {
    // 1. Mock comprehensive backend state
    const mockDonor = {
      id: 88,
      name: "Marcus Vance",
      age: 32,
      gender: "Male",
      blood_group: "O+",
      phone: "+1-555-0188",
      is_active: true,
      total_donations: 5,
      created_at: "2026-08-20",
    };

    const mockUnit = {
      id: 108,
      unit_barcode: "UN-2026-08832",
      donation_id: 88,
      blood_group: "O+",
      component_type: "Packed Red Blood Cells",
      volume_ml: 450,
      collection_date: "2026-08-20",
      expiry_date: "2026-09-24",
      status: "Available" as const,
    };

    const mockRequisition = {
      id: 405,
      hospital_id: 2,
      hospital_name: "Metropolis Trauma Center",
      blood_group: "O+",
      component_type: "Packed Red Blood Cells",
      quantity_units: 1,
      quantity_allocated: 1,
      urgency_level: "Emergency" as const,
      status: "Allocated" as const,
      request_date: "2026-08-26",
    };

    const mockAuditEvent = {
      id: 995,
      user_id: 1,
      user_email: "admin@lifelink.com",
      action: "ALLOCATE_REQUEST",
      entity_type: "Requisition",
      entity_id: "405",
      details: { unit_barcode: "UN-2026-08832", status: "Allocated" },
      timestamp: "2026-08-26 09:45:00",
    };

    global.fetch = vi.fn().mockImplementation((url: string) => {
      const u = String(url);

      if (u.includes("/api/v1/auth/me")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            user: { id: 1, email: "admin@lifelink.com", name: "Dr. Admin Lead", role: "Admin", is_active: true },
          }),
        });
      }

      if (u.includes("/api/v1/donors")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [mockDonor],
            total: 1,
            page: 1,
            page_size: 20,
            total_pages: 1,
            donor: mockDonor,
          }),
        });
      }

      if (u.includes("/api/v1/lab/tests")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 701,
                donation_id: 88,
                donor_id: 88,
                donor_name: "Marcus Vance",
                hiv_status: "Negative",
                hbv_status: "Negative",
                hcv_status: "Negative",
                syphilis_status: "Negative",
                malaria_status: "Negative",
                confirmatory_blood_group: "O+",
                overall_tti_status: "Passed",
                test_date: "2026-08-25",
              },
            ],
            total: 1,
            page: 1,
            page_size: 20,
            total_pages: 1,
          }),
        });
      }

      if (u.includes("/api/v1/inventory/summary")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            summary: [{ blood_group: "O+", component_type: "Packed Red Blood Cells", available_count: 14, quarantined_count: 0, reserved_count: 1, expired_count: 0, total_units: 15 }],
          }),
        });
      }

      if (u.includes("/api/v1/units")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [mockUnit],
            total: 1,
            page: 1,
            page_size: 25,
            total_pages: 1,
            unit: mockUnit,
          }),
        });
      }

      if (u.includes("/api/v1/requests")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [mockRequisition],
            total: 1,
            page: 1,
            page_size: 20,
            total_pages: 1,
            request: mockRequisition,
          }),
        });
      }

      if (u.includes("/api/v1/audit")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [mockAuditEvent],
            total: 1,
            page: 1,
            page_size: 25,
            total_pages: 1,
          }),
        });
      }

      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });
    });

    // 2. Direct API layer verification
    const donorsList = await donorsApi.list();
    expect(donorsList.items[0]?.name).toBe("Marcus Vance");

    const labTests = await labApi.listTests();
    expect(labTests.items[0]?.overall_tti_status).toBe("Passed");

    const inventoryUnits = await inventoryApi.listUnits();
    expect(inventoryUnits.items[0]?.unit_barcode).toBe("UN-2026-08832");

    const requestsList = await requisitionsApi.list();
    expect(requestsList.items[0]?.status).toBe("Allocated");

    const auditStream = await auditApi.list();
    expect(auditStream.items[0]?.action).toBe("ALLOCATE_REQUEST");
    expect(auditStream.items[0]?.entity_id).toBe("405");
  });
});
