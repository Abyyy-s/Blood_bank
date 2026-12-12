import { UserRole } from "@/auth/types";
import {
  Users,
  FlaskConical,
  Boxes,
  Cpu,
  Building2,
  ShieldCheck,
  LucideIcon,
} from "lucide-react";

export interface WorkstationDef {
  id: string;
  name: string;
  path: string;
  roles: UserRole[];
  description: string;
  icon: LucideIcon;
  shortcutIndex: number;
}

export const WORKSTATIONS: WorkstationDef[] = [
  {
    id: "donors",
    name: "Donor Screening & Intake",
    path: "/app/donors",
    roles: ["Admin", "Staff"],
    description: "Donor registration, physiological vitals assessment, and phlebotomy intake.",
    icon: Users,
    shortcutIndex: 1,
  },
  {
    id: "lab",
    name: "Laboratory TTI Clearance",
    path: "/app/lab",
    roles: ["Admin", "Staff"],
    description: "5-gate spectrophotometric infectious disease testing and release certification.",
    icon: FlaskConical,
    shortcutIndex: 2,
  },
  {
    id: "inventory",
    name: "Cryogenic Vault Matrix",
    path: "/app/inventory",
    roles: ["Admin", "Staff", "Hospital"],
    description: "Real-time thermal monitoring, quarantine stock, and available blood component reserve.",
    icon: Boxes,
    shortcutIndex: 3,
  },
  {
    id: "allocate",
    name: "Deterministic FIFO Allocator",
    path: "/app/allocate",
    roles: ["Admin", "Staff"],
    description: "Emergency requisition matching using oldest-viable FIFO algorithm to minimize discard.",
    icon: Cpu,
    shortcutIndex: 4,
  },
  {
    id: "hospital",
    name: "Hospital Requisitions & Dispatch",
    path: "/app/hospital",
    roles: ["Admin", "Hospital"],
    description: "ICU blood requisitions, active courier cold-chain tracking, and bedside verification.",
    icon: Building2,
    shortcutIndex: 5,
  },
  {
    id: "audit",
    name: "Cryptographic Audit Ledger",
    path: "/app/audit",
    roles: ["Admin"],
    description: "Immutable chain records, security event logs, and operational governance telemetry.",
    icon: ShieldCheck,
    shortcutIndex: 6,
  },
];

export function getAuthorizedWorkstations(role?: UserRole): WorkstationDef[] {
  if (!role) return [];
  return WORKSTATIONS.filter((w) => w.roles.includes(role));
}

export function getCurrentWorkstation(pathname: string): WorkstationDef | undefined {
  return WORKSTATIONS.find((w) => pathname.startsWith(w.path));
}
