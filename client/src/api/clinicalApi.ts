import { apiClient } from "./apiClient";

interface Pagination {
  total_items: number;
  page: number;
  page_size: number;
  total_pages: number;
}

async function listRecords<T>(url: string, map: (row: T) => T) {
  const response = await apiClient.get<PaginatedResult<T> & { pagination?: Pagination }>(url);
  const pagination = response.pagination;
  return {
    ...response,
    ...pagination,
    total: pagination?.total_items ?? response.total,
    items: response.items.map(map),
  };
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// -----------------------------------------------------------------------------
// 1. Donor Types & API
// -----------------------------------------------------------------------------
function mapDonor(row: Donor): Donor {
  return { ...row, id: row.donor_id ?? row.id };
}

export interface Donor {
  donor_id?: number;
  id: number;
  name: string;
  age: number;
  gender: string;
  blood_group: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  donor_type: string;
  is_active: boolean;
  total_donations: number;
  last_donation_date?: string;
  created_at: string;
  eligibility_status?: string;
}

function mapScreening(row: DonorScreening) {
  return { ...row, id: row.health_id ?? row.id, is_eligible: row.is_eligible ?? row.eligibility_status === "Eligible" };
}

export interface DonorScreening {
  health_id?: number;
  eligibility_status?: string;
  id: number;
  donor_id: number;
  screening_date: string;
  hemoglobin_level: number;
  bp: string;
  weight: number;
  pulse?: number;
  temperature_celsius?: number;
  disease_detected: string;
  is_eligible: boolean;
  rejection_reason?: string;
  created_at: string;
}

export interface DonorEligibility {
  is_eligible: boolean;
  reasons: string[];
  next_eligible_date?: string;
}

export const donorsApi = {
  list: async (params?: { search?: string; blood_group?: string; is_active?: boolean; page?: number; page_size?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set("search", params.search);
    if (params?.blood_group) searchParams.set("blood_group", params.blood_group);
    if (params?.is_active !== undefined) searchParams.set("is_active", String(params.is_active));
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.page_size) searchParams.set("page_size", String(params.page_size));

    const qs = searchParams.toString();
    return listRecords<Donor>(`/api/v1/donors/${qs ? `?${qs}` : ""}`, mapDonor);
  },

  get: async (donorId: number) => {
    return apiClient.get<{ donor: Donor }>(`/api/v1/donors/${donorId}`).then(res => ({ ...res, donor: mapDonor(res.donor)}));
  },

  register: async (data: {
    name: string;
    age: number;
    gender: string;
    blood_group: string;
    phone: string;
    email?: string;
    address?: string;
    city?: string;
    donor_type?: string;
  }) => {
    return apiClient.post<{ message: string; donor: Donor }>("/api/v1/donors/", data).then(res => ({ ...res, donor: mapDonor(res.donor)}));
  },

  recordScreening: async (donorId: number, data: {
    hemoglobin_level: number;
    screening_date: string;
    bp: string;
    weight: number;
    pulse?: number;
    temperature_celsius?: number;
    disease_detected?: string;
  }) => {
    return apiClient.post<{ message: string; screening: DonorScreening }>(`/api/v1/donors/${donorId}/screenings`, data).then(res => ({ ...res, screening: mapScreening(res.screening)}));
  },

  listScreenings: async (donorId: number) => {
    return apiClient.get<{ screenings: DonorScreening[] }>(`/api/v1/donors/${donorId}/screenings`).then(res => ({ screenings: res.screenings.map(mapScreening) }));
  },

  checkEligibility: async (donorId: number, targetDate?: string) => {
    const qs = targetDate ? `?target_date=${targetDate}` : "";
    return apiClient.get<{ eligibility: DonorEligibility }>(`/api/v1/donors/${donorId}/eligibility${qs}`);
  },
};

// -----------------------------------------------------------------------------
// 2. Laboratory TTI Types & API
// -----------------------------------------------------------------------------
function mapLabTest(row: LabTest): LabTest {
  return { ...row, id: row.test_id ?? row.id };
}

export interface LabTest {
  test_id?: number;
  id: number;
  donation_id: number;
  donor_id: number;
  donor_name: string;
  hiv_status: "Negative" | "Positive" | "Indeterminate";
  hbv_status: "Negative" | "Positive" | "Indeterminate";
  hcv_status: "Negative" | "Positive" | "Indeterminate";
  syphilis_status: "Negative" | "Positive" | "Indeterminate";
  malaria_status: "Negative" | "Positive" | "Indeterminate";
  confirmatory_blood_group: string;
  overall_tti_status: "Passed" | "Failed" | "Pending";
  test_date: string;
  remarks?: string;
  tested_by_user_id?: number;
}

export const labApi = {
  listTests: async (params?: { status?: string; page?: number; page_size?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set("status", params.status);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.page_size) searchParams.set("page_size", String(params.page_size));

    const qs = searchParams.toString();
    return listRecords<LabTest>(`/api/v1/lab/tests${qs ? `?${qs}` : ""}`, mapLabTest);
  },

  getTest: async (testId: number) => {
    return apiClient.get<{ lab_test: LabTest }>(`/api/v1/lab/tests/${testId}`).then(res => ({ ...res, lab_test: mapLabTest(res.lab_test)}));
  },

  recordTest: async (data: {
    donation_id: number;
    hiv_status: string;
    hbv_status: string;
    hcv_status: string;
    syphilis_status: string;
    malaria_status: string;
    confirmatory_blood_group: string;
    remarks?: string;
  }) => {
    return apiClient.post<{
      message: string;
      lab_test: LabTest;
      overall_tti_status: string;
      child_units: Array<{ id: number; unit_barcode: string; status: string }>;
    }>("/api/v1/lab/tests", data).then(res => ({ ...res, lab_test: mapLabTest(res.lab_test) }));
  },
};

// -----------------------------------------------------------------------------
// 3. Inventory & Serialized Units Types & API
// -----------------------------------------------------------------------------
export interface InventoryStockSummary {
  available_units?: number;
  quarantined_units?: number;
  reserved_units?: number;
  blood_group: string;
  component_type: string;
  available_count: number;
  quarantined_count: number;
  reserved_count: number;
  expired_count: number;
  total_units: number;
}

function mapBloodUnit(row: BloodUnit): BloodUnit {
  return { ...row, id: row.unit_id ?? row.id, unit_barcode: row.unit_number ?? row.unit_barcode };
}

export interface BloodUnit {
  unit_id?: number;
  unit_number?: string;
  id: number;
  unit_barcode: string;
  donation_id: number;
  blood_group: string;
  component_type: string;
  volume_ml: number;
  collection_date: string;
  expiry_date: string;
  status: "Quarantined" | "Available" | "Reserved" | "Issued" | "Discarded";
  storage_location?: string;
  temperature_celsius?: number;
}

export const inventoryApi = {
  getSummary: async (params?: { blood_group?: string; component_type?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.blood_group) searchParams.set("blood_group", params.blood_group);
    if (params?.component_type) searchParams.set("component_type", params.component_type);

    const qs = searchParams.toString();
    return apiClient.get<{ summary: InventoryStockSummary[] }>(`/api/v1/inventory/summary${qs ? `?${qs}` : ""}`).then(res => ({
      summary: res.summary.map(row => ({
        ...row,
        available_count: row.available_units ?? row.available_count,
        quarantined_count: row.quarantined_units ?? row.quarantined_count,
        reserved_count: row.reserved_units ?? row.reserved_count,
      })),
    }));
  },

  reconcile: async () => {
    return apiClient.post<{ message: string }>("/api/v1/inventory/reconcile");
  },

  listUnits: async (params?: { blood_group?: string; component_type?: string; status?: string; page?: number; page_size?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.blood_group) searchParams.set("blood_group", params.blood_group);
    if (params?.component_type) searchParams.set("component_type", params.component_type);
    if (params?.status) searchParams.set("status", params.status);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.page_size) searchParams.set("page_size", String(params.page_size));

    const qs = searchParams.toString();
    return listRecords<BloodUnit>(`/api/v1/units/${qs ? `?${qs}` : ""}`, mapBloodUnit);
  },

  getUnit: async (unitBarcode: string) => {
    return apiClient.get<{ unit: BloodUnit }>(`/api/v1/units/${encodeURIComponent(unitBarcode)}`).then(res => ({ ...res, unit: mapBloodUnit(res.unit)}));
  },

  intakeDonation: async (data: {
    donor_id: number;
    bank_id?: number;
    donation_date?: string;
    collection_type?: string;
    volume_ml?: number;
    screening_id?: number;
  }) => {
    return apiClient.post<{ message: string; donation: { donation_id: number }; blood_units: BloodUnit[] }>("/api/v1/donations/", data);
  },
};

// -----------------------------------------------------------------------------
// 4. Requisitions & FIFO Allocation Types & API
// -----------------------------------------------------------------------------
function mapBloodRequisition(row: BloodRequisition): BloodRequisition {
  return { ...row, id: row.request_id ?? row.id, quantity_allocated: row.quantity_allocated ?? (["Allocated", "Dispatched", "Completed"].includes(row.status) ? row.quantity_units : 0) };
}

export interface BloodRequisition {
  request_id?: number;
  id: number;
  hospital_id: number;
  hospital_name?: string;
  blood_group: string;
  component_type: string;
  quantity_units: number;
  quantity_allocated: number;
  urgency_level: "Critical" | "High" | "Medium" | "Low";
  status: "Pending" | "Approved" | "Allocated" | "Dispatched" | "Completed" | "Rejected" | "Cancelled";
  request_date: string;
  rejection_reason?: string;
}

export interface FifoAllocationResult {
  request_id?: number;
  requisition_id: number;
  quantity_requested: number;
  quantity_allocated: number;
  allocations: Array<{
    allocation_id: number;
    unit_id: number;
    unit_number?: string;
    unit_barcode: string;
    blood_group: string;
    collection_date: string;
    expiry_date: string;
  }>;
}

export const requisitionsApi = {
  list: async (params?: { status?: string; blood_group?: string; urgency_level?: string; page?: number; page_size?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set("status", params.status);
    if (params?.blood_group) searchParams.set("blood_group", params.blood_group);
    if (params?.urgency_level) searchParams.set("urgency_level", params.urgency_level);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.page_size) searchParams.set("page_size", String(params.page_size));

    const qs = searchParams.toString();
    return listRecords<BloodRequisition>(`/api/v1/requests/${qs ? `?${qs}` : ""}`, mapBloodRequisition);
  },

  get: async (requestId: number) => {
    return apiClient.get<{ request: BloodRequisition }>(`/api/v1/requests/${requestId}`).then(res => ({ ...res, request: mapBloodRequisition(res.request)}));
  },

  create: async (data: {
    hospital_id?: number;
    blood_group: string;
    component_type: string;
    quantity_units: number;
    urgency_level: string;
  }) => {
    return apiClient.post<{ message: string; request: BloodRequisition }>("/api/v1/requests/", data).then(res => ({ ...res, request: mapBloodRequisition(res.request)}));
  },

  triage: async (requestId: number, action: "approve" | "reject", rejectionReason?: string) => {
    return apiClient.post<{ message: string; request: BloodRequisition }>(`/api/v1/requests/${requestId}/triage`, {
      action,
      rejection_reason: rejectionReason,
    }).then(res => ({ ...res, request: mapBloodRequisition(res.request) }));
  },

  cancel: async (requestId: number) => {
    return apiClient.post<{ message: string; request: BloodRequisition }>(`/api/v1/requests/${requestId}/cancel`).then(res => ({ ...res, request: mapBloodRequisition(res.request)}));
  },

  allocateFifo: async (requestId: number, bankId = 1) => {
    return apiClient.post<{ message: string; result: FifoAllocationResult }>(
      `/api/v1/allocations/requests/${requestId}/allocate`,
      { bank_id: bankId }
    ).then(({message, result}) => ({
      message,
      result: {
        ...result,
        requisition_id: result.request_id ?? result.requisition_id,
        allocations: result.allocations.map(row => ({...row, unit_barcode: row.unit_number ?? row.unit_barcode})),
      },
    }));
  },

  dispatch: async (requestId: number, courierName: string, trackingNumber?: string) => {
    return apiClient.post<{ message: string; result: unknown }>(
      `/api/v1/allocations/requests/${requestId}/dispatch`,
      { courier_name: courierName, tracking_number: trackingNumber }
    );
  },

  evaluateReturn: async (data: {
    unit_id: number;
    request_id: number;
    minutes_since_issue: number;
    seal_intact: boolean;
    packaging_unopened: boolean;
    temperature_celsius: number;
    evaluation_notes?: string;
  }) => {
    return apiClient.post<{ message: string; result: { decision: string; details: unknown } }>(
      "/api/v1/allocations/returns/evaluate",
      data
    );
  },
};

// -----------------------------------------------------------------------------
// 5. Audit & Governance Types & API
// -----------------------------------------------------------------------------
function mapAuditLogEvent(row: AuditLogEvent): AuditLogEvent {
  return { ...row, id: row.log_id ?? row.id, timestamp: row.created_at ?? row.timestamp, details: row.after_state ?? row.before_state ?? row.details };
}

export interface AuditLogEvent {
  log_id?: number;
  created_at?: string;
  after_state?: string;
  before_state?: string;
  id: number;
  user_id?: number;
  user_email?: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details?: Record<string, unknown> | string;
  ip_address?: string;
  timestamp: string;
}

export const auditApi = {
  list: async (params?: {
    action?: string;
    entity_type?: string;
    entity_id?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    page_size?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.action) searchParams.set("action", params.action);
    if (params?.entity_type) searchParams.set("entity_type", params.entity_type);
    if (params?.entity_id) searchParams.set("entity_id", params.entity_id);
    if (params?.start_date) searchParams.set("start_date", params.start_date);
    if (params?.end_date) searchParams.set("end_date", params.end_date);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.page_size) searchParams.set("page_size", String(params.page_size));

    const qs = searchParams.toString();
    return listRecords<AuditLogEvent>(`/api/v1/audit/${qs ? `?${qs}` : ""}`, mapAuditLogEvent);
  },

  get: async (logId: number) => {
    return apiClient.get<{ audit_log: AuditLogEvent }>(`/api/v1/audit/${logId}`).then(res => ({ ...res, audit_log: mapAuditLogEvent(res.audit_log)}));
  },
};
