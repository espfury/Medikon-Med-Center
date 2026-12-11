export type DoctorStatus = 'available' | 'off' | 'lunch' | 'busy';

export interface Specialty {
  id: string;
  name: string;
  short: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialtyId: string;
  experience: number;
  schedule: string;
  hours: string;
  /** Working hours start, “HH:MM” — the booking calendar uses these. */
  workStart?: string;
  /** Working hours end, “HH:MM”. */
  workEnd?: string;
  /** Working days (0 = Yakshanba … 6 = Shanba). Empty/undefined = Du–Sha. */
  workDays?: number[];
  price: number;
  photo: string;
  status: DoctorStatus;
  bio: string;
  education: string;
}

export interface LabCategory {
  id: string;
  /** Exact Russian clinical name from the price list. */
  name: string;
  /** Short Uzbek hint shown under the Russian name. */
  uzHint?: string;
}

export interface LabTest {
  id: string;
  /** Exact Russian test name from the price list. */
  name: string;
  /** Short Uzbek hint (optional). */
  uzHint?: string;
  categoryId: string;
  /** Price in so'm. `null` = price on request (“Narxni aniqlang”). */
  price: number | null;
  turnaroundLabel: string;
  turnaroundHours: number;
  fasting: boolean;
  prep: string[];
  note: string;
}

export interface Ward {
  id: string;
  name: string;
  tagline: string;
  price: number;
  area: string;
  capacity: string;
  included: string[];
  excluded: string[];
  photos: string[];
}

export interface Hotspot {
  id: string;
  zone: string;
  specialtyId: string;
  title: string;
  text: string;
  cta: string;
  position: [number, number, number];
}

export interface Facility {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface InstagramVideo {
  id: string;
  title: string;
  caption: string;
  thumbnail: string;
  instagramUrl: string;
}

export type InfographicTemplate = 'lab-prep' | 'symptom-guide' | 'ward-compare' | 'image';

export interface Infographic {
  id: string;
  title: string;
  description: string;
  template: InfographicTemplate;
  image: string;
}

export interface ClinicInfo {
  name: string;
  tagline: string;
  phone: string;
  phone2: string;
  emergency: string;
  address: string;
  landmark: string;
  hours: string;
  logo: string;
  mapCoords: string;
  mapUrl: string;
  mapEmbed: string;
  instagram: string;
}

export interface AppointmentRequest {
  id: string;
  doctorId: string;
  doctorName: string;
  patientName: string;
  phone: string;
  preferredTime: string;
  createdAt: string;
  status: 'new' | 'confirmed' | 'done';
}

export interface Settings {
  adminPin: string;
}

export interface MediaAssets {
  bodyModelUrl: string;
  luxModelUrl: string;
  superLuxModelUrl: string;
}

export interface ClinicStatusState {
  /** Automatic from working hours, or a forced override chosen in the Admin Portal. */
  mode: 'auto' | 'open' | 'break' | 'closed';
  /** Badge label shown in the top navbar (default: “Klinika ochiq”). */
  label: string;
}

export interface AppData {
  clinic: ClinicInfo;
  specialties: Specialty[];
  doctors: Doctor[];
  labCategories: LabCategory[];
  labTests: LabTest[];
  /** Catalog revision: a lower value is replaced by the built-in catalog. */
  labCatalogVersion?: number;
  wards: Ward[];
  hotspots: Hotspot[];
  facilities: Facility[];
  videos: InstagramVideo[];
  infographics: Infographic[];
  requests: AppointmentRequest[];
  settings: Settings;
  assets: MediaAssets;
  /** Top navbar clinic status badge control (synced via clinic_state). */
  clinicStatus: ClinicStatusState;
  /** Right-side time / note text of the top navbar clinic status badge. */
  clinicHoursStatus: string;
}

export interface Room3DAsset {
  luxUrl: string;
  superLuxUrl: string;
  bodyModelUrl: string;
}
